import {
  bookingCalendarSchema,
  bookingListSchema,
  courtSchema,
  organisationSchema,
  venueSchema,
  type BookingList,
} from "@yoorker/contracts";
import { sql } from "kysely";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp, istAt, type TestApp } from "../testing/test-app";
import { maskPhone } from "./desk.service";

let t: TestApp;
let owner: { userId: string; cookie: string };
let deskStaff: { userId: string; cookie: string };
let gateStaff: { userId: string; cookie: string };
let outsider: { userId: string; cookie: string };
let player: { userId: string; cookie: string };
let venueId: string;
let otherVenueId: string;
let turf1: string;
let turf2: string;
let otherCourt: string;
const refs: Record<string, string> = {};

// The test clock starts on Monday 14 Dec 2026 at 06:00 IST.
const MONDAY = "2026-12-14";
const MONDAY_6AM = "2026-12-14T00:30:00Z";

const range = (from: string, to: string) =>
  sql<string>`tstzrange(${from}::timestamptz, ${to}::timestamptz, '[)')`;

async function walkIn(
  courtId: string,
  from: string,
  to: string,
  name: string,
  phone: string | null,
  then?: { status?: "COMPLETED" | "CANCELLED" | "NO_SHOW"; paid?: boolean },
) {
  const minutes = (Date.parse(to) - Date.parse(from)) / 60_000;
  const row = await t.db
    .insertInto("booking")
    .values({
      court_id: courtId,
      during: range(from, to),
      minutes,
      sport: "FOOTBALL",
      source: "WALK_IN",
      status: "CONFIRMED",
      payment_status: then?.paid ? "PAID" : "NOT_PAID",
      payment_mode: then?.paid ? "CASH" : null,
      player_name: name,
      player_phone: phone,
      price_paise: 120_000,
      price_source: "HOURLY",
    })
    .returning(["id", "number"])
    .executeTakeFirstOrThrow();
  if (then?.status) {
    await t.db
      .updateTable("booking")
      .set({ status: then.status })
      .where("id", "=", row.id)
      .execute();
  }
  return `BK-${String(row.number).padStart(5, "0")}`;
}

async function venueWithCourts(organisationId: string, slug: string, courts: string[]) {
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
  const ids: string[] = [];
  for (const name of courts) {
    const court = await t
      .http()
      .post(`/venues/${id}/courts`)
      .set("Cookie", owner.cookie)
      .send({ name, sports: ["FOOTBALL"], surface: "ARTIFICIAL_TURF", capacity: 14 })
      .expect(201);
    const courtId = courtSchema.parse(court.body).id;
    await t
      .http()
      .put(`/courts/${courtId}/schedule`)
      .set("Cookie", owner.cookie)
      .send({ startStepMinutes: 30, durations: [{ minutes: 60 }], alwaysOpen: true })
      .expect(200);
    await t
      .http()
      .put(`/courts/${courtId}/prices`)
      .set("Cookie", owner.cookie)
      .send({ basePricePerHourPaise: 120_000, rules: [] })
      .expect(200);
    ids.push(courtId);
  }
  return { id, courts: ids };
}

const calendar = (query: string, cookie = owner.cookie, venue = venueId) =>
  t.http().get(`/venues/${venue}/bookings/calendar?${query}`).set("Cookie", cookie);
const list = (query: string, cookie = owner.cookie) =>
  t.http().get(`/venues/${venueId}/bookings?${query}`).set("Cookie", cookie);
const listed = async (query: string, cookie?: string): Promise<BookingList> =>
  bookingListSchema.parse((await list(query, cookie).expect(200)).body);

beforeAll(async () => {
  t = await createTestApp();
  t.clock.set(MONDAY_6AM);
  owner = await t.signIn("9811100101");
  deskStaff = await t.signIn("9811100102");
  gateStaff = await t.signIn("9811100103");
  outsider = await t.signIn("9811100104");
  player = await t.signInWithGoogle({ subject: "desk-player", name: "Kabir Nair" });
  await t.db
    .updateTable("app_user")
    .set({ phone: "+919811100199" })
    .where("id", "=", player.userId)
    .execute();

  const org = await t
    .http()
    .post("/organisations")
    .set("Cookie", owner.cookie)
    .send({ name: "Green Arena" })
    .expect(201);
  const organisationId = organisationSchema.parse(org.body).id;
  const main = await venueWithCourts(organisationId, "green-arena-desk", ["Turf 1", "Turf 2"]);
  venueId = main.id;
  [turf1, turf2] = main.courts as [string, string];
  const other = await venueWithCourts(organisationId, "green-arena-desk-2", ["Pitch A"]);
  otherVenueId = other.id;
  otherCourt = other.courts[0]!;

  await t.db
    .insertInto("membership")
    .values([
      {
        organisation_id: organisationId,
        user_id: deskStaff.userId,
        role: "STAFF",
        access: ["bookings", "checkin"],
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

  refs.pastSunday = await walkIn(
    turf1,
    "2026-12-13T13:30Z",
    "2026-12-13T14:30Z",
    "Arjun Singh",
    "+919811100041",
    { status: "COMPLETED", paid: true },
  );
  refs.pastSaturday = await walkIn(
    turf2,
    "2026-12-12T12:30Z",
    "2026-12-12T13:30Z",
    "Dev Rao",
    null,
    { status: "NO_SHOW" },
  );
  refs.morning = await walkIn(
    turf2,
    "2026-12-14T01:30Z",
    "2026-12-14T02:30Z",
    "Priya Kapoor",
    "+919811100043",
    { paid: true },
  );
  refs.evening = await walkIn(
    turf1,
    "2026-12-14T12:30Z",
    "2026-12-14T13:30Z",
    "Rohan Mehta",
    "+919811100042",
  );
  refs.overnight = await walkIn(
    turf2,
    "2026-12-14T18:00Z",
    "2026-12-14T19:30Z",
    "Night Owls FC",
    "+919811100044",
  );
  refs.cancelled = await walkIn(
    turf1,
    "2026-12-15T04:30Z",
    "2026-12-15T05:30Z",
    "Sameer Jain",
    "+919811100045",
    { status: "CANCELLED" },
  );
  await walkIn(
    otherCourt,
    "2026-12-14T12:30Z",
    "2026-12-14T13:30Z",
    "Other Venue",
    "+919811100046",
  );

  const held = await t
    .http()
    .post(`/courts/${turf1}/bookings`)
    .set("Cookie", player.cookie)
    .send({
      date: MONDAY,
      startsAt: istAt(MONDAY, "20:00"),
      minutes: 60,
      idempotencyKey: "desk-hold-0001",
    })
    .expect(201);
  refs.held = held.body.reference;

  await t
    .http()
    .post(`/venues/${venueId}/blocks`)
    .set("Cookie", owner.cookie)
    .send({
      from: `${MONDAY}T09:00`,
      to: `${MONDAY}T11:00`,
      reason: "MAINTENANCE",
      courtIds: [turf1],
    })
    .expect(201);
});

afterAll(async () => {
  await t?.close();
});

beforeEach(() => {
  t.clock.set(MONDAY_6AM);
});

describe("bookings calendar (TURF-308)", () => {
  it("shows a day's bookings and blocks across every court, in the venue's time", async () => {
    const day = bookingCalendarSchema.parse((await calendar(`from=${MONDAY}`).expect(200)).body);
    expect(day).toMatchObject({ venueId, timezone: "Asia/Kolkata", from: MONDAY, days: 1 });
    expect(day.courts.map((c) => c.name)).toEqual(["Turf 1", "Turf 2"]);
    expect(day.bookings.map((b) => b.reference)).toEqual([
      refs.morning,
      refs.evening,
      refs.held,
      refs.overnight,
    ]);
    expect(day.bookings[1]).toMatchObject({
      courtId: turf1,
      courtName: "Turf 1",
      date: MONDAY,
      start: "18:00",
      end: "19:00",
      status: "CONFIRMED",
      paymentStatus: "NOT_PAID",
      source: "WALK_IN",
      player: { name: "Rohan Mehta", phone: "+919811100042", phoneMasked: false },
      pricePaise: 120_000,
    });
    expect(day.bookings[2]).toMatchObject({
      status: "HELD",
      source: "ONLINE",
      player: { name: "Kabir Nair", phone: "+919811100199" },
    });
    expect(day.bookings[3]).toMatchObject({
      date: MONDAY,
      start: "23:30",
      end: "01:00",
      minutes: 90,
    });
    expect(day.blocks).toEqual([
      expect.objectContaining({
        courtId: turf1,
        from: `${MONDAY}T09:00`,
        to: `${MONDAY}T11:00`,
        reason: "MAINTENANCE",
      }),
    ]);
  });

  it("shows a week, cancelled bookings included", async () => {
    const week = bookingCalendarSchema.parse(
      (await calendar(`from=2026-12-12&days=7`).expect(200)).body,
    );
    expect(week.bookings.map((b) => b.reference)).toEqual(
      expect.arrayContaining([refs.pastSaturday, refs.pastSunday, refs.cancelled]),
    );
    expect(week.bookings).toHaveLength(7);
    await calendar(`from=${MONDAY}&days=8`).expect(400);
  });

  it("drops a hold once it has run out, even before the sweep marks it", async () => {
    t.clock.set("2026-12-14T00:36:00Z");
    const day = bookingCalendarSchema.parse((await calendar(`from=${MONDAY}`).expect(200)).body);
    expect(day.bookings.map((b) => b.reference)).not.toContain(refs.held);
  });
});

describe("bookings list and search (TURF-308)", () => {
  it("lists today, upcoming and past", async () => {
    expect((await listed("when=today")).items.map((b) => b.reference)).toEqual([
      refs.morning,
      refs.evening,
      refs.held,
      refs.overnight,
    ]);
    const upcoming = (await listed("when=upcoming")).items.map((b) => b.reference);
    expect(upcoming).toEqual([refs.morning, refs.evening, refs.held, refs.overnight]);
    expect((await listed("when=upcoming&status=CANCELLED")).items.map((b) => b.reference)).toEqual([
      refs.cancelled,
    ]);
    expect((await listed("when=past")).items.map((b) => b.reference)).toEqual([
      refs.pastSunday,
      refs.pastSaturday,
    ]);
  });

  it("finds a booking by name, phone number or reference", async () => {
    const find = async (q: string) =>
      (await listed(`when=upcoming&q=${encodeURIComponent(q)}`)).items.map((b) => b.reference);
    expect(await find("priya")).toEqual([refs.morning]);
    expect(await find("98111 00042")).toEqual([refs.evening]);
    expect(await find("+91 9811100042")).toEqual([refs.evening]);
    expect(await find("00199")).toEqual([refs.held]);
    expect(await find(refs.overnight!)).toEqual([refs.overnight]);
    expect(await find(refs.overnight!.toLowerCase().replace("-", ""))).toEqual([refs.overnight]);
    expect(await find("50%_")).toEqual([]);
  });

  it("filters by court and payment", async () => {
    expect((await listed(`when=today&courtId=${turf2}`)).items.map((b) => b.reference)).toEqual([
      refs.morning,
      refs.overnight,
    ]);
    expect((await listed("when=today&payment=PAID")).items.map((b) => b.reference)).toEqual([
      refs.morning,
    ]);
  });

  it("pages through results without repeats", async () => {
    const first = await listed("when=today&limit=3");
    expect(first.items).toHaveLength(3);
    expect(first.nextCursor).not.toBeNull();
    const second = await listed(`when=today&limit=3&cursor=${first.nextCursor}`);
    expect(second.items.map((b) => b.reference)).toEqual([refs.overnight]);
    expect(second.nextCursor).toBeNull();
    await list("when=today&cursor=not-a-cursor").expect(400);
  });
});

describe("who can see bookings (TURF-308)", () => {
  it("masks players' phone numbers for staff", async () => {
    const day = bookingCalendarSchema.parse(
      (await calendar(`from=${MONDAY}`, deskStaff.cookie).expect(200)).body,
    );
    expect(day.bookings.find((b) => b.reference === refs.evening)?.player).toEqual({
      name: "Rohan Mehta",
      phone: "+91 98••• ••042",
      phoneMasked: true,
    });
    expect(maskPhone("+447700900123")).toBe("+44•••123");
  });

  it("keeps staff to their venues and to the bookings area", async () => {
    await calendar(`from=${MONDAY}`, deskStaff.cookie, otherVenueId).expect(404);
    await calendar(`from=${MONDAY}`, gateStaff.cookie).expect(403);
    await list("when=today", gateStaff.cookie).expect(403);
  });

  it("hides a venue from people outside the organisation", async () => {
    await calendar(`from=${MONDAY}`, outsider.cookie).expect(404);
    await calendar(`from=${MONDAY}`, owner.cookie, "00000000-0000-4000-8000-000000000000").expect(
      404,
    );
  });
});
