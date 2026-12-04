import {
  arrivalsSchema,
  courtSchema,
  deskBookingSchema,
  organisationSchema,
  venueSchema,
} from "@yoorker/contracts";
import { sql } from "kysely";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp, istAt, type TestApp } from "../testing/test-app";
import { HoldExpiry } from "./hold-expiry";

let t: TestApp;
let owner: { userId: string; cookie: string };
let gateStaff: { userId: string; cookie: string };
let coachStaff: { userId: string; cookie: string };
let outsider: { userId: string; cookie: string };
let venueId: string;
let courtId: string;
let otherVenueId: string;
let keys = 0;

// The test clock starts on Monday 14 Dec 2026 at 06:00 IST.
const MONDAY = "2026-12-14";
const MONDAY_6AM = "2026-12-14T00:30:00Z";

const book = async ({ start, ...body }: Record<string, unknown>, cookie = owner.cookie) =>
  t
    .http()
    .post(`/venues/${venueId}/bookings`)
    .set("Cookie", cookie)
    .send({
      courtId,
      date: MONDAY,
      minutes: 60,
      playerName: "Rohan Mehta",
      playerPhone: "98111 00042",
      paid: true,
      paymentMode: "CASH",
      idempotencyKey: `gate-key-${++keys}`,
      startsAt: istAt((body.date as string | undefined) ?? MONDAY, start as string),
      ...body,
    })
    .expect(201)
    .then((res) => deskBookingSchema.parse(res.body));

const act = (bookingId: string, path: string, cookie = owner.cookie, body: object = {}) =>
  t
    .http()
    .post(`/venues/${venueId}/bookings/${bookingId}/${path}`)
    .set("Cookie", cookie)
    .send(body);

const at = (iso: string) => t.clock.set(iso);

async function venueWithCourt(organisationId: string, slug: string) {
  const venue = await t
    .http()
    .post(`/organisations/${organisationId}/venues`)
    .set("Cookie", owner.cookie)
    .send({
      slug,
      name: "Green Arena",
      address: "Sector 57, Gurugram, Haryana",
      location: { lat: 28.4211, lng: 77.0878 },
      city: { name: "Gurugram", state: "Haryana" },
    })
    .expect(201);
  const id = venueSchema.parse(venue.body).id;
  const court = await t
    .http()
    .post(`/venues/${id}/courts`)
    .set("Cookie", owner.cookie)
    .send({ name: "Turf 1", sports: ["FOOTBALL"], surface: "ARTIFICIAL_TURF", capacity: 14 })
    .expect(201);
  const court1 = courtSchema.parse(court.body).id;
  await t
    .http()
    .put(`/courts/${court1}/schedule`)
    .set("Cookie", owner.cookie)
    .send({
      startStepMinutes: 30,
      durations: [{ minutes: 60 }, { minutes: 90 }],
      days: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        weekday,
        windows: [{ opens: "06:00", closes: "23:00" }],
      })),
    })
    .expect(200);
  await t
    .http()
    .put(`/courts/${court1}/prices`)
    .set("Cookie", owner.cookie)
    .send({
      basePricePerHourPaise: 120_000,
      rules: [
        {
          name: "Evening",
          weekdays: [1, 2, 3, 4, 5, 6, 7],
          from: "18:00",
          to: "00:00",
          unit: "PER_HOUR",
          pricePaise: 160_000,
        },
      ],
    })
    .expect(200);
  return { id, courtId: court1 };
}

beforeAll(async () => {
  t = await createTestApp();
  owner = await t.signIn("9811100301");
  gateStaff = await t.signIn("9811100302");
  coachStaff = await t.signIn("9811100303");
  outsider = await t.signIn("9811100304");
  const org = await t
    .http()
    .post("/organisations")
    .set("Cookie", owner.cookie)
    .send({ name: "Green Arena" })
    .expect(201);
  const organisationId = organisationSchema.parse(org.body).id;
  ({ id: venueId, courtId } = await venueWithCourt(organisationId, "green-arena-gate"));
  ({ id: otherVenueId } = await venueWithCourt(organisationId, "green-arena-gate-2"));
  await t.db
    .insertInto("membership")
    .values([
      {
        organisation_id: organisationId,
        user_id: gateStaff.userId,
        role: "STAFF",
        access: ["checkin"],
        venue_ids: [venueId],
      },
      {
        organisation_id: organisationId,
        user_id: coachStaff.userId,
        role: "STAFF",
        access: ["customers"],
        venue_ids: [venueId],
      },
    ])
    .execute();
});

afterAll(async () => {
  await t?.close();
});

beforeEach(() => {
  at(MONDAY_6AM);
});

describe("check-in at the gate (TURF-602)", () => {
  it("checks a group in from an hour before, and takes payment at the same time", async () => {
    const booking = await book({ start: "07:00", paid: false, paymentMode: null });
    const res = await act(booking.id, "check-in", owner.cookie, { paymentMode: "UPI" }).expect(200);
    expect(deskBookingSchema.parse(res.body)).toMatchObject({
      status: "CONFIRMED",
      paymentStatus: "PAID",
      paymentMode: "UPI",
      checkedInAt: MONDAY_6AM.replace("Z", ".000Z"),
    });
    expect(res.body.checkedInBy).not.toBeNull();
    const again = await act(booking.id, "check-in", owner.cookie, { paymentMode: "CASH" }).expect(
      200,
    );
    expect(again.body).toMatchObject({ paymentMode: "UPI", checkedInAt: res.body.checkedInAt });

    const later = await book({ start: "13:00" });
    expect((await act(later.id, "check-in").expect(409)).body.message).toBe(
      "Too early to check in. Check-in opens at 12:00 PM",
    );

    const audit = await t.db
      .selectFrom("audit_log")
      .select(["action", "after"])
      .where("entity_id", "=", booking.id)
      .execute();
    expect(audit).toEqual([
      {
        action: "booking.check_in",
        after: expect.objectContaining({ paymentStatus: "PAID", paymentMode: "UPI" }),
      },
    ]);
  });

  it("tells open dashboards when someone checks in", async () => {
    const booking = await book({ start: "08:00" });
    at("2026-12-14T02:20:00Z"); // 07:50 IST
    const count = async () =>
      Number(
        (
          await t.db
            .selectFrom("outbox")
            .select((eb) => eb.fn.countAll().as("n"))
            .where("event", "=", "slot_changed")
            .executeTakeFirstOrThrow()
        ).n,
      );
    const before = await count();
    await act(booking.id, "check-in").expect(200);
    expect(await count()).toBe(before + 1);
  });

  it("undoes a check-in tapped on the wrong booking", async () => {
    const booking = await book({ start: "09:00" });
    at("2026-12-14T03:00:00Z"); // 08:30 IST
    await act(booking.id, "check-in").expect(200);
    const undone = await t
      .http()
      .delete(`/venues/${venueId}/bookings/${booking.id}/check-in`)
      .set("Cookie", owner.cookie)
      .expect(200);
    expect(undone.body).toMatchObject({
      status: "CONFIRMED",
      checkedInAt: null,
      checkedInBy: null,
    });
  });

  it("marks a no-show only once the start has passed and nobody checked in", async () => {
    const booking = await book({ start: "10:00" });
    expect((await act(booking.id, "no-show").expect(409)).body.message).toBe(
      "This booking starts at 10:00 AM. Wait until then",
    );
    at("2026-12-14T04:45:00Z"); // 10:15 IST
    const res = await act(booking.id, "no-show").expect(200);
    expect(res.body.status).toBe("NO_SHOW");
    await act(booking.id, "no-show").expect(200);
    expect((await act(booking.id, "check-in").expect(409)).body.message).toBe(
      "This booking is marked as a no-show",
    );

    const arrived = await book({ start: "11:00", paid: false, paymentMode: null });
    at("2026-12-14T05:35:00Z"); // 11:05 IST
    await act(arrived.id, "check-in").expect(200);
    expect((await act(arrived.id, "no-show").expect(409)).body.message).toBe(
      "They checked in. Undo the check-in first",
    );
  });

  it("completes a booking by hand, or by itself once a checked-in group's time is over", async () => {
    const early = await book({ start: "14:00" });
    await act(early.id, "complete").expect(409);
    at("2026-12-14T08:45:00Z"); // 14:15 IST
    expect((await act(early.id, "complete").expect(200)).body.status).toBe("COMPLETED");
    await act(early.id, "complete").expect(200);
    expect((await act(early.id, "check-in").expect(409)).body.message).toBe(
      "This booking is already completed",
    );

    at(MONDAY_6AM);
    const played = await book({ start: "16:00" });
    const missed = await book({ start: "17:00" });
    at("2026-12-14T10:35:00Z"); // 16:05 IST
    await act(played.id, "check-in").expect(200);
    at("2026-12-14T12:35:00Z"); // 18:05 IST
    expect(await t.app.get(HoldExpiry).completePlayed()).toBeGreaterThanOrEqual(1);
    const status = async (id: string) =>
      (
        await t.db
          .selectFrom("booking")
          .select("status")
          .where("id", "=", id)
          .executeTakeFirstOrThrow()
      ).status;
    expect(await status(played.id)).toBe("COMPLETED");
    expect(await status(missed.id)).toBe("CONFIRMED");
  });

  it("refuses check-in once the booking has ended", async () => {
    const booking = await book({ start: "19:00" });
    at("2026-12-14T14:35:00Z"); // 20:05 IST
    expect((await act(booking.id, "check-in").expect(409)).body.message).toBe(
      "This booking has ended. Mark it completed or a no-show",
    );
  });

  it("lists today's arrivals for gate staff, who see numbers masked", async () => {
    const booking = await book({ start: "21:00", playerName: "Gate list" });
    const res = await t
      .http()
      .get(`/venues/${venueId}/arrivals`)
      .set("Cookie", gateStaff.cookie)
      .expect(200);
    const arrivals = arrivalsSchema.parse(res.body);
    expect(arrivals.date).toBe(MONDAY);
    const starts = arrivals.bookings.map((b) => b.startsAt);
    expect(starts).toEqual([...starts].sort());
    expect(arrivals.bookings.find((b) => b.id === booking.id)?.player).toMatchObject({
      name: "Gate list",
      phone: "+91 98••• ••042",
      phoneMasked: true,
    });
    at("2026-12-14T15:20:00Z"); // 20:50 IST
    await act(booking.id, "check-in", gateStaff.cookie).expect(200);
  });

  it("lets only staff with Check-in or Bookings act at the gate", async () => {
    const booking = await book({ start: "22:00" });
    await t
      .http()
      .get(`/venues/${venueId}/bookings/calendar?from=${MONDAY}`)
      .set("Cookie", gateStaff.cookie)
      .expect(403);
    await t.http().get(`/venues/${venueId}/arrivals`).set("Cookie", coachStaff.cookie).expect(403);
    await act(booking.id, "check-in", coachStaff.cookie).expect(403);
    await act(booking.id, "check-in", outsider.cookie).expect(404);
    await t
      .http()
      .post(`/venues/${otherVenueId}/bookings/${booking.id}/check-in`)
      .set("Cookie", owner.cookie)
      .send({})
      .expect(404);
  });

  it("never stores a check-in on a booking that didn't happen", async () => {
    const { id } = await book({ start: "06:00", date: "2026-12-15" });
    await expect(
      t.db
        .updateTable("booking")
        .set({ status: "NO_SHOW", checked_in_at: sql<Date>`now()` })
        .where("id", "=", id)
        .execute(),
    ).rejects.toThrow(/booking_check_in_live/);
  });
});
