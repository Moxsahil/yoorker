import {
  bookingCalendarSchema,
  courtSchema,
  customerLookupSchema,
  deskBookingSchema,
  deskSlotsSchema,
  organisationSchema,
  venueSchema,
} from "@yoorker/contracts";
import { sql } from "kysely";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp, istAt, type TestApp } from "../testing/test-app";

let t: TestApp;
let owner: { userId: string; cookie: string };
let deskStaff: { userId: string; cookie: string };
let gateStaff: { userId: string; cookie: string };
let outsider: { userId: string; cookie: string };
let venueId: string;
let courtId: string;
let otherCourtId: string;
let keys = 0;

// The test clock starts on Monday 14 Dec 2026 at 06:00 IST.
const MONDAY = "2026-12-14";
const MONDAY_6AM = "2026-12-14T00:30:00Z";

const book = ({ start, ...body }: Record<string, unknown>, cookie = owner.cookie) =>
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
      idempotencyKey: `desk-key-${++keys}`,
      ...(typeof start === "string"
        ? { startsAt: istAt((body.date as string | undefined) ?? MONDAY, start) }
        : {}),
      ...body,
    });

const deskSlots = async (court: string, date: string) =>
  deskSlotsSchema.parse(
    (
      await t
        .http()
        .get(`/venues/${venueId}/bookings/slots?courtId=${court}&date=${date}&minutes=60`)
        .set("Cookie", owner.cookie)
        .expect(200)
    ).body,
  );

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
  owner = await t.signIn("9811100201");
  deskStaff = await t.signIn("9811100202");
  gateStaff = await t.signIn("9811100203");
  outsider = await t.signIn("9811100204");
  const org = await t
    .http()
    .post("/organisations")
    .set("Cookie", owner.cookie)
    .send({ name: "Green Arena" })
    .expect(201);
  const organisationId = organisationSchema.parse(org.body).id;
  ({ id: venueId, courtId } = await venueWithCourt(organisationId, "green-arena-walk-ins"));
  ({ courtId: otherCourtId } = await venueWithCourt(organisationId, "green-arena-walk-ins-2"));
  await t.db
    .insertInto("membership")
    .values([
      {
        organisation_id: organisationId,
        user_id: deskStaff.userId,
        role: "STAFF",
        access: ["bookings"],
        venue_ids: [venueId],
      },
      {
        organisation_id: organisationId,
        user_id: gateStaff.userId,
        role: "STAFF",
        access: ["checkin"],
        venue_ids: [venueId],
      },
    ])
    .execute();
  await t
    .http()
    .post(`/venues/${venueId}/blocks`)
    .set("Cookie", owner.cookie)
    .send({
      from: `${MONDAY}T12:00`,
      to: `${MONDAY}T13:00`,
      reason: "MAINTENANCE",
      courtIds: [courtId],
    })
    .expect(201);
});

afterAll(async () => {
  await t?.close();
});

beforeEach(() => {
  t.clock.set(MONDAY_6AM);
});

describe("walk-in and phone bookings (TURF-305)", () => {
  it("books a paid walk-in at once, at the court's price less the discount", async () => {
    const res = await book({ start: "18:00", discountPaise: 20_000 }).expect(201);
    const booking = deskBookingSchema.parse(res.body);
    expect(booking).toMatchObject({
      courtId,
      date: MONDAY,
      start: "18:00",
      end: "19:00",
      status: "CONFIRMED",
      paymentStatus: "PAID",
      paymentMode: "CASH",
      source: "WALK_IN",
      pricePaise: 140_000,
      discountPaise: 20_000,
      priceRuleName: "Evening",
      player: { name: "Rohan Mehta", phone: "+919811100042", phoneMasked: false },
    });
    const day = bookingCalendarSchema.parse(
      (
        await t
          .http()
          .get(`/venues/${venueId}/bookings/calendar?from=${MONDAY}`)
          .set("Cookie", owner.cookie)
          .expect(200)
      ).body,
    );
    expect(day.bookings.map((b) => b.id)).toContain(booking.id);
  });

  it("takes a phone booking to be paid later", async () => {
    const res = await book({
      start: "20:00",
      minutes: 90,
      source: "PHONE",
      paid: false,
      paymentMode: null,
      playerName: "Priya Kapoor",
      playerPhone: "+91 98111-00043",
    }).expect(201);
    expect(deskBookingSchema.parse(res.body)).toMatchObject({
      source: "PHONE",
      paymentStatus: "NOT_PAID",
      paymentMode: null,
      minutes: 90,
      pricePaise: 240_000,
      player: { phone: "+919811100043" },
    });
  });

  it("gives the same booking back when the desk retries", async () => {
    const first = await book({ start: "09:00", idempotencyKey: "desk-retry-0001" }).expect(201);
    const again = await book({ start: "09:00", idempotencyKey: "desk-retry-0001" }).expect(200);
    expect(again.body.id).toBe(first.body.id);
  });

  it("says just taken when the time is already booked, and refuses blocked time", async () => {
    await book({ start: "07:00" }).expect(201);
    const clash = await book({ start: "07:00" }).expect(409);
    expect(clash.body.message).toBe("Just taken. Pick another time.");
    await book({ start: "06:30", minutes: 90 }).expect(409);
    const blocked = await book({ start: "12:00" }).expect(409);
    expect(blocked.body.message).toBe("That time is blocked. Pick another time.");
  });

  it("checks what the desk sends", async () => {
    const noMode = await book({ start: "14:00", paymentMode: null }).expect(400);
    expect(JSON.stringify(noMode.body)).toContain("Pick how they paid");
    const tooMuch = await book({ start: "14:00", discountPaise: 200_000 }).expect(400);
    expect(tooMuch.body.message).toBe("The discount can't be more than the price");
    await book({ start: "14:15" }).expect(400);
    await book({ start: "14:00", playerPhone: "12345" }).expect(400);
    await book({ start: "14:00", playerName: "  " }).expect(400);
    await book({ start: "14:00", discountPaise: 150 }).expect(400);
    await book({ start: "14:00", date: "2026-12-12" }).expect(400);
    await book({ start: "14:00", courtId: otherCourtId }).expect(404);
  });

  it("can book the slot already under way for a group at the gate", async () => {
    t.clock.set("2026-12-14T00:50:00Z"); // 06:20 IST
    const free = await deskSlots(courtId, MONDAY);
    expect(free.slots[0]).toMatchObject({ start: "06:00", status: "FREE", started: true });
    expect(free.slots.find((s) => s.start === "07:00")).toMatchObject({ status: "BOOKED" });
    await book({ start: "06:00", playerName: "Gate group" }).expect(201);
    t.clock.set("2026-12-14T02:00:00Z"); // 07:30 IST
    expect((await book({ start: "06:00" }).expect(400)).body.message).toBe(
      "That time is already over",
    );
  });

  it("checks in a paid walk-in whose time has started, and no one else", async () => {
    t.clock.set("2026-12-14T05:00:00Z"); // 10:30 IST
    const paid = await book({ start: "10:00", playerName: "Paid group" }).expect(201);
    expect(deskBookingSchema.parse(paid.body)).toMatchObject({
      checkedInAt: "2026-12-14T05:00:00.000Z",
      checkedInBy: "Staff",
    });
    const next = await book({ start: "11:00", playerName: "Next group" }).expect(201);
    expect(next.body.checkedInAt).toBeNull();

    t.clock.set("2026-12-14T08:40:00Z"); // 14:10 IST
    const owing = await book({ start: "14:00", paid: false, paymentMode: null }).expect(201);
    expect(owing.body.checkedInAt).toBeNull();

    t.clock.set("2026-12-14T10:40:00Z"); // 16:10 IST
    const phoned = await book({ start: "16:00", source: "PHONE" }).expect(201);
    expect(phoned.body.checkedInAt).toBeNull();
  });

  it("books after midnight in a window that opened the evening before", async () => {
    const created = await t
      .http()
      .post(`/venues/${venueId}/courts`)
      .set("Cookie", owner.cookie)
      .send({ name: "Night turf", sports: ["FOOTBALL"], surface: "ARTIFICIAL_TURF", capacity: 14 })
      .expect(201);
    const night = courtSchema.parse(created.body).id;
    await t
      .http()
      .put(`/courts/${night}/schedule`)
      .set("Cookie", owner.cookie)
      .send({
        startStepMinutes: 30,
        durations: [{ minutes: 60 }],
        days: [
          {
            weekday: 1,
            windows: [
              { opens: "00:00", closes: "03:00" },
              { opens: "18:00", closes: "02:00" },
            ],
          },
        ],
      })
      .expect(200);
    await t
      .http()
      .put(`/courts/${night}/prices`)
      .set("Cookie", owner.cookie)
      .send({ basePricePerHourPaise: 120_000, rules: [] })
      .expect(200);

    t.clock.set("2026-12-14T18:00:00Z"); // Monday 23:30 IST
    const morning = await book({ courtId: night, startsAt: istAt(MONDAY, "00:00") }).expect(400);
    expect(morning.body.message).toBe("That time is already over");
    const tonight = await book({
      courtId: night,
      startsAt: istAt("2026-12-15", "00:00"),
      playerName: "Night Owls",
      playerPhone: null,
      paid: false,
      paymentMode: null,
    }).expect(201);
    expect(deskBookingSchema.parse(tonight.body)).toMatchObject({
      date: "2026-12-15",
      start: "00:00",
      end: "01:00",
      pricePaise: 120_000,
    });

    t.clock.set("2026-12-14T19:40:00Z"); // Tuesday 01:10 IST
    const left = await deskSlots(night, MONDAY);
    expect(left.slots.map((s) => [s.start, s.status, s.started])).toEqual([
      ["00:30", "BOOKED", false],
      ["01:00", "FREE", true],
    ]);
    const walkIn = await book({
      courtId: night,
      startsAt: istAt("2026-12-15", "01:00"),
      playerPhone: null,
    }).expect(201);
    expect(walkIn.body).toMatchObject({ start: "01:00", checkedInAt: "2026-12-14T19:40:00.000Z" });

    t.clock.set("2026-12-14T20:40:00Z"); // Tuesday 02:10 IST
    expect((await deskSlots(night, MONDAY)).slots).toEqual([]);
    await book({
      courtId: night,
      date: "2026-12-13",
      startsAt: istAt("2026-12-13", "18:00"),
    }).expect(400);
  });

  it("finds a returning player by phone number", async () => {
    const known = customerLookupSchema.parse(
      (
        await t
          .http()
          .get(`/venues/${venueId}/customers/lookup?phone=${encodeURIComponent("9811100042")}`)
          .set("Cookie", owner.cookie)
          .expect(200)
      ).body,
    );
    expect(known).toMatchObject({
      phone: "+919811100042",
      name: "Rohan Mehta",
      lastPlayedOn: MONDAY,
    });
    expect(known.bookings).toBeGreaterThanOrEqual(2);
    const unknown = await t
      .http()
      .get(`/venues/${venueId}/customers/lookup?phone=9811100999`)
      .set("Cookie", owner.cookie)
      .expect(200);
    expect(unknown.body).toMatchObject({ name: null, bookings: 0, lastPlayedOn: null });
    const masked = await t
      .http()
      .get(`/venues/${venueId}/customers/lookup?phone=9811100042`)
      .set("Cookie", deskStaff.cookie)
      .expect(200);
    expect(masked.body).toMatchObject({ phone: "+91 98••• ••042", name: "Rohan Mehta" });
  });

  it("lets staff with the Bookings area take walk-ins, and no one else", async () => {
    const res = await book({ start: "15:00", paymentMode: "UPI" }, deskStaff.cookie).expect(201);
    expect(deskBookingSchema.parse(res.body)).toMatchObject({
      paymentMode: "UPI",
      player: { phone: "+91 98••• ••042", phoneMasked: true },
    });
    await book({ start: "16:00" }, gateStaff.cookie).expect(403);
    await book({ start: "16:00" }, outsider.cookie).expect(404);
  });

  it("never stores a paid desk booking without how it was paid", async () => {
    await expect(
      t.db
        .insertInto("booking")
        .values({
          court_id: courtId,
          during: sql<string>`tstzrange('2026-12-15T04:30Z', '2026-12-15T05:30Z', '[)')`,
          minutes: 60,
          sport: "FOOTBALL",
          source: "WALK_IN",
          status: "CONFIRMED",
          payment_status: "PAID",
          player_name: "No mode",
          price_paise: 120_000,
          price_source: "HOURLY",
        })
        .execute(),
    ).rejects.toThrow(/booking_desk_paid_has_mode/);
  });
});
