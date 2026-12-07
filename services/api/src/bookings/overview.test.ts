import {
  courtSchema,
  deskBookingSchema,
  organisationSchema,
  venueOverviewSchema,
  venueSchema,
  type VenueOverview,
} from "@yoorker/contracts";
import type { StaffAccess } from "@yoorker/db";
import { sql } from "kysely";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp, istAt, type TestApp } from "../testing/test-app";

let t: TestApp;
let owner: { userId: string; cookie: string };
let player: { userId: string; cookie: string };
let gateStaff: { userId: string; cookie: string };
let deskStaff: { userId: string; cookie: string };
let moneyStaff: { userId: string; cookie: string };
let coachStaff: { userId: string; cookie: string };
let outsider: { userId: string; cookie: string };
let venueId: string;
const courts = { turf1: "", turf2: "" };
const seeded: Record<string, string> = {};

const MONDAY = "2026-12-14";
const MONDAY_6_30_PM = "2026-12-14T13:00:00Z";

interface Seed {
  key: string;
  court: "turf1" | "turf2";
  date: string;
  start: string;
  source?: "WALK_IN" | "PHONE" | "ONLINE";
  status?: "CONFIRMED" | "COMPLETED" | "NO_SHOW" | "CANCELLED";
  payment?: "NOT_PAID" | "PAID" | "REFUNDED";
  name?: string;
  phone?: string;
  createdAt?: string;
  changedAt?: string;
  checkedInAt?: string;
}

async function seed(s: Seed) {
  const startsAt = new Date(istAt(s.date, s.start));
  const endsAt = new Date(startsAt.getTime() + 3_600_000);
  const online = s.source === "ONLINE";
  const payment = s.payment ?? "NOT_PAID";
  const paidAtDesk = !online && payment !== "NOT_PAID";
  const { id } = await t.db
    .insertInto("booking")
    .values({
      court_id: courts[s.court],
      during: sql<string>`tstzrange(${startsAt}, ${endsAt}, '[)')`,
      minutes: 60,
      sport: "FOOTBALL",
      source: s.source ?? "WALK_IN",
      status: online ? "HELD" : "CONFIRMED",
      payment_status: paidAtDesk ? "PAID" : "NOT_PAID",
      payment_mode: paidAtDesk ? "CASH" : null,
      hold_expires_at: online ? new Date(Date.now() + 300_000) : null,
      player_id: online ? player.userId : null,
      player_name: online ? null : (s.name ?? "Rohan Mehta"),
      player_phone: online ? null : (s.phone ?? "+919811100042"),
      price_paise: online ? 180_000 : 120_000,
      price_source: "HOURLY",
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  const abandoned = online && payment === "NOT_PAID";
  if (online && !abandoned) {
    await t.db
      .updateTable("booking")
      .set({ status: "CONFIRMED", payment_status: "PAID" })
      .where("id", "=", id)
      .execute();
  }
  if (s.checkedInAt) {
    await t.db
      .updateTable("booking")
      .set({ checked_in_at: new Date(s.checkedInAt), checked_in_by: owner.userId })
      .where("id", "=", id)
      .execute();
  }
  if (s.status && s.status !== "CONFIRMED") {
    await t.db
      .updateTable("booking")
      .set({
        status: s.status,
        ...(payment === "REFUNDED" ? { payment_status: "REFUNDED" as const } : {}),
      })
      .where("id", "=", id)
      .execute();
  }
  await sql`
    update booking
    set created_at = ${new Date(s.createdAt ?? "2026-12-01T00:00:00Z")},
        status_changed_at = ${new Date(s.changedAt ?? s.createdAt ?? "2026-12-01T00:00:00Z")}
    where id = ${id}
  `.execute(t.db);
  seeded[s.key] = id;
}

const overview = async (from: string, to: string, cookie = owner.cookie) =>
  venueOverviewSchema.parse(
    (
      await t
        .http()
        .get(`/venues/${venueId}/overview?from=${from}&to=${to}`)
        .set("Cookie", cookie)
        .expect(200)
    ).body,
  );

const keyOf = (id: string) => Object.entries(seeded).find(([, v]) => v === id)?.[0] ?? id;

beforeAll(async () => {
  t = await createTestApp();
  owner = await t.signIn("9811100501");
  player = await t.signIn("9811100507");
  gateStaff = await t.signIn("9811100502");
  deskStaff = await t.signIn("9811100503");
  moneyStaff = await t.signIn("9811100504");
  coachStaff = await t.signIn("9811100505");
  outsider = await t.signIn("9811100506");
  const org = await t
    .http()
    .post("/organisations")
    .set("Cookie", owner.cookie)
    .send({ name: "Green Arena" })
    .expect(201);
  const organisationId = organisationSchema.parse(org.body).id;
  const venue = await t
    .http()
    .post(`/organisations/${organisationId}/venues`)
    .set("Cookie", owner.cookie)
    .send({
      slug: "green-arena-overview",
      name: "Green Arena",
      address: "Sector 57, Gurugram, Haryana",
      location: { lat: 28.4211, lng: 77.0878 },
      city: { name: "Gurugram", state: "Haryana" },
    })
    .expect(201);
  venueId = venueSchema.parse(venue.body).id;
  for (const [key, name] of [
    ["turf1", "Turf 1"],
    ["turf2", "Turf 2"],
  ] as const) {
    const created = await t
      .http()
      .post(`/venues/${venueId}/courts`)
      .set("Cookie", owner.cookie)
      .send({ name, sports: ["FOOTBALL"], surface: "ARTIFICIAL_TURF", capacity: 14 })
      .expect(201);
    courts[key] = courtSchema.parse(created.body).id;
    await t
      .http()
      .put(`/courts/${courts[key]}/schedule`)
      .set("Cookie", owner.cookie)
      .send({
        startStepMinutes: 30,
        durations: [{ minutes: 60 }],
        days: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
          weekday,
          windows: [{ opens: "06:00", closes: "02:00" }],
        })),
      })
      .expect(200);
    await t
      .http()
      .put(`/courts/${courts[key]}/prices`)
      .set("Cookie", owner.cookie)
      .send({ basePricePerHourPaise: 120_000, rules: [] })
      .expect(200);
  }
  const staff = (userId: string, access: StaffAccess[]) => ({
    organisation_id: organisationId,
    user_id: userId,
    role: "STAFF" as const,
    access,
    venue_ids: [venueId],
  });
  await t.db
    .insertInto("membership")
    .values([
      staff(gateStaff.userId, ["checkin"]),
      staff(deskStaff.userId, ["bookings"]),
      staff(moneyStaff.userId, ["bookings", "earnings"]),
      staff(coachStaff.userId, ["customers"]),
    ])
    .execute();

  const seeds: Seed[] = [
    {
      key: "dec5-rohan",
      court: "turf1",
      date: "2026-12-05",
      start: "18:00",
      payment: "PAID",
      status: "COMPLETED",
    },
    {
      key: "dec5-kabir",
      court: "turf2",
      date: "2026-12-05",
      start: "19:00",
      payment: "PAID",
      status: "COMPLETED",
      name: "Kabir Malik",
      phone: "+919811100044",
    },
    {
      key: "dec12-online-refunded",
      court: "turf1",
      date: "2026-12-12",
      start: "18:00",
      source: "ONLINE",
      payment: "REFUNDED",
      status: "CANCELLED",
      changedAt: istAt("2026-12-13", "21:00"),
    },
    {
      key: "dec12-abandoned",
      court: "turf2",
      date: "2026-12-12",
      start: "07:00",
      source: "ONLINE",
      status: "CANCELLED",
      createdAt: istAt(MONDAY, "18:24"),
      changedAt: istAt(MONDAY, "18:25"),
    },
    {
      key: "dec13-rohan",
      court: "turf1",
      date: "2026-12-13",
      start: "19:00",
      payment: "PAID",
      status: "COMPLETED",
      changedAt: istAt("2026-12-13", "20:00"),
    },
    {
      key: "dec13-no-show",
      court: "turf2",
      date: "2026-12-13",
      start: "20:00",
      source: "PHONE",
      status: "NO_SHOW",
      name: "Aarav Singh",
      phone: "+919811100043",
      changedAt: istAt("2026-12-13", "20:30"),
    },
    {
      key: "night-owls",
      court: "turf2",
      date: MONDAY,
      start: "00:30",
      payment: "PAID",
      status: "COMPLETED",
      name: "Night Owls",
      phone: "+919811100045",
      createdAt: istAt("2026-12-13", "23:50"),
    },
    {
      key: "played-at-5",
      court: "turf1",
      date: MONDAY,
      start: "17:00",
      status: "COMPLETED",
      createdAt: istAt(MONDAY, "16:50"),
      checkedInAt: istAt(MONDAY, "16:55"),
    },
    {
      key: "in-play-unpaid",
      court: "turf2",
      date: MONDAY,
      start: "18:00",
      name: "Meera Joshi",
      phone: "+919811100046",
      createdAt: istAt(MONDAY, "17:58"),
      checkedInAt: istAt(MONDAY, "18:05"),
    },
    {
      key: "phone-at-8",
      court: "turf1",
      date: MONDAY,
      start: "20:00",
      source: "PHONE",
      name: "Team Falcons",
      phone: "+919811100047",
      createdAt: istAt(MONDAY, "18:20"),
    },
    {
      key: "paid-at-9",
      court: "turf2",
      date: MONDAY,
      start: "21:00",
      payment: "PAID",
      name: "Priya Gupta",
      phone: "+919811100048",
    },
    {
      key: "tomorrow",
      court: "turf1",
      date: "2026-12-15",
      start: "19:00",
      source: "PHONE",
      name: "Team Falcons",
      phone: "+919811100047",
    },
    { key: "sunday", court: "turf1", date: "2026-12-20", start: "19:00", payment: "PAID" },
    { key: "next-tuesday", court: "turf1", date: "2026-12-22", start: "19:00", payment: "PAID" },
  ];
  for (const s of seeds) await seed(s);

  t.clock.set(MONDAY_6_30_PM);
  const hold = await t
    .http()
    .post(`/courts/${courts.turf1}/bookings`)
    .set("Cookie", player.cookie)
    .send({
      date: MONDAY,
      startsAt: istAt(MONDAY, "22:00"),
      minutes: 60,
      idempotencyKey: "overview-hold-1",
    })
    .expect(201);
  seeded["being-booked"] = hold.body.id;
  await sql`update booking set created_at = ${new Date(istAt(MONDAY, "18:29"))} where id = ${hold.body.id}`.execute(
    t.db,
  );
});

afterAll(async () => {
  await t?.close();
});

beforeEach(() => {
  t.clock.set(MONDAY_6_30_PM);
});

describe("venue overview (TURF-408)", () => {
  it("counts today's bookings by the venue's own calendar day, with yesterday to compare", async () => {
    const o = await overview(MONDAY, MONDAY);
    expect(o).toMatchObject({ venueId, timezone: "Asia/Kolkata", now: "2026-12-14T13:00:00.000Z" });
    expect(o.current).toMatchObject({
      from: MONDAY,
      to: MONDAY,
      days: 1,
      bookings: 5,
      cancelled: 0,
      noShows: 0,
      atDesk: 5,
      bookedMinutes: 300,
      customers: 5,
      newCustomers: 4,
      money: { collectedPaise: 240_000, toCollectPaise: 360_000, refundedPaise: 0 },
    });
    expect(o.previous).toMatchObject({
      from: "2026-12-13",
      to: "2026-12-13",
      days: 1,
      bookings: 2,
      cancelled: 0,
      noShows: 1,
      bookedMinutes: 120,
      customers: 2,
      newCustomers: 1,
      money: { collectedPaise: 120_000, toCollectPaise: 0, refundedPaise: 0 },
    });
    expect(o.current.byHour).toEqual([
      { hour: 0, bookings: 1, collectedPaise: 120_000 },
      { hour: 17, bookings: 1, collectedPaise: 0 },
      { hour: 18, bookings: 1, collectedPaise: 0 },
      { hour: 20, bookings: 1, collectedPaise: 0 },
      { hour: 21, bookings: 1, collectedPaise: 120_000 },
    ]);
    expect(o.current.byDay).toEqual([{ date: MONDAY, bookings: 5, collectedPaise: 240_000 }]);
    expect(
      Object.fromEntries(
        o.current.courts.map((c) => [c.courtId === courts.turf1 ? "turf1" : "turf2", c]),
      ),
    ).toEqual({
      turf1: { courtId: courts.turf1, bookings: 2, bookedMinutes: 120, collectedPaise: 0 },
      turf2: { courtId: courts.turf2, bookings: 3, bookedMinutes: 180, collectedPaise: 240_000 },
    });
  });

  it("sums a 7-day period against the 7 days before it and skips abandoned checkouts", async () => {
    const o = await overview("2026-12-08", MONDAY);
    expect(o.current).toMatchObject({
      from: "2026-12-08",
      to: MONDAY,
      days: 7,
      bookings: 7,
      cancelled: 1,
      noShows: 1,
      atDesk: 7,
      bookedMinutes: 420,
      customers: 6,
      newCustomers: 5,
      money: { collectedPaise: 360_000, toCollectPaise: 360_000, refundedPaise: 180_000 },
    });
    expect(o.previous).toMatchObject({
      from: "2026-12-01",
      to: "2026-12-07",
      bookings: 2,
      customers: 2,
      newCustomers: 2,
      money: { collectedPaise: 240_000, toCollectPaise: 0, refundedPaise: 0 },
    });
    expect(o.current.byDay).toEqual([
      { date: "2026-12-12", bookings: 0, collectedPaise: 0 },
      { date: "2026-12-13", bookings: 2, collectedPaise: 120_000 },
      { date: MONDAY, bookings: 5, collectedPaise: 240_000 },
    ]);
  });

  it("shows today at the gate, what's coming up and who still has to pay", async () => {
    const o = await overview(MONDAY, MONDAY);
    expect(o.today).toMatchObject({ date: MONDAY, bookings: 5, checkedIn: 2, toCome: 2 });
    expect(o.today.unpaid.map((b) => keyOf(b.id))).toEqual([
      "played-at-5",
      "in-play-unpaid",
      "phone-at-8",
    ]);
    expect(o.upcoming).toMatchObject({ nextSevenDays: 4, notPaid: 2 });
    expect(o.upcoming.next.map((b) => keyOf(b.id))).toEqual([
      "phone-at-8",
      "paid-at-9",
      "tomorrow",
      "sunday",
      "next-tuesday",
    ]);
    expect(o.upcoming.next[0]).toMatchObject({
      courtName: "Turf 1",
      start: "20:00",
      player: { name: "Team Falcons", phone: "+919811100047", phoneMasked: false },
      paymentStatus: "NOT_PAID",
      source: "PHONE",
    });
  });

  it("lists the latest booking events, newest first, without holds or completions", async () => {
    const o = await overview(MONDAY, MONDAY);
    expect(o.activity.map((e) => [e.kind, keyOf(e.booking.id)])).toEqual([
      ["BOOKED", "phone-at-8"],
      ["CHECKED_IN", "in-play-unpaid"],
      ["BOOKED", "in-play-unpaid"],
      ["CHECKED_IN", "played-at-5"],
      ["BOOKED", "played-at-5"],
      ["BOOKED", "night-owls"],
      ["CANCELLED", "dec12-online-refunded"],
      ["NO_SHOW", "dec13-no-show"],
    ]);
    expect(o.activity[0]).toMatchObject({
      at: istAt(MONDAY, "18:20"),
      booking: { player: { name: "Team Falcons" }, courtName: "Turf 1" },
    });
  });

  it("picks up a walk-in booked at the desk straight away", async () => {
    const before = await overview(MONDAY, MONDAY);
    const walkIn = await t
      .http()
      .post(`/venues/${venueId}/bookings`)
      .set("Cookie", owner.cookie)
      .send({
        courtId: courts.turf2,
        date: MONDAY,
        startsAt: istAt(MONDAY, "22:00"),
        minutes: 60,
        playerName: "Late Lions",
        playerPhone: "98111 00049",
        paid: false,
        paymentMode: null,
        idempotencyKey: "overview-walk-in-1",
      })
      .expect(201)
      .then((res) => deskBookingSchema.parse(res.body));
    const after = await overview(MONDAY, MONDAY);
    expect(after.current.bookings).toBe(before.current.bookings + 1);
    expect(after.current.newCustomers).toBe(before.current.newCustomers + 1);
    expect(after.today.toCome).toBe(before.today.toCome + 1);
    expect(after.today.unpaid.map((b) => b.id)).toContain(walkIn.id);
    expect(after.upcoming.nextSevenDays).toBe(before.upcoming.nextSevenDays + 1);
    expect(after.current.money!.toCollectPaise).toBe(
      before.current.money!.toCollectPaise + 120_000,
    );
    await t.db.deleteFrom("booking").where("id", "=", walkIn.id).execute();
  });

  it("hides money from staff without earnings and masks phone numbers", async () => {
    const strip = (o: VenueOverview) => ({
      money: [o.current.money, o.previous.money],
      courts: o.current.courts.map((c) => c.collectedPaise),
      days: o.current.byDay.map((d) => d.collectedPaise),
      hours: o.current.byHour.map((h) => h.collectedPaise),
    });
    for (const staff of [gateStaff, deskStaff]) {
      const o = await overview(MONDAY, MONDAY, staff.cookie);
      expect(strip(o)).toEqual({
        money: [null, null],
        courts: [null, null],
        days: [null],
        hours: [null, null, null, null, null],
      });
      expect(o.current.bookings).toBe(5);
      expect(o.upcoming.next[0]!.player).toEqual({
        name: "Team Falcons",
        phone: "+91 98••• ••047",
        phoneMasked: true,
      });
    }
    const paid = await overview(MONDAY, MONDAY, moneyStaff.cookie);
    expect(paid.current.money).toEqual({
      collectedPaise: 240_000,
      toCollectPaise: 360_000,
      refundedPaise: 0,
    });
    expect(paid.upcoming.next[0]!.player.phoneMasked).toBe(true);
  });

  it("refuses people without bookings or check-in access, and hides the venue from others", async () => {
    await t
      .http()
      .get(`/venues/${venueId}/overview?from=${MONDAY}&to=${MONDAY}`)
      .set("Cookie", coachStaff.cookie)
      .expect(403);
    await t
      .http()
      .get(`/venues/${venueId}/overview?from=${MONDAY}&to=${MONDAY}`)
      .set("Cookie", outsider.cookie)
      .expect(404);
    await t.http().get(`/venues/${venueId}/overview?from=${MONDAY}&to=${MONDAY}`).expect(401);
  });

  it("checks the dates: in order, real days and at most 92 of them", async () => {
    const get = (query: string) =>
      t.http().get(`/venues/${venueId}/overview?${query}`).set("Cookie", owner.cookie);
    await get(`from=${MONDAY}&to=2026-12-13`).expect(400);
    await get(`from=2026-09-13&to=${MONDAY}`).expect(400);
    await get(`from=2026-12-14`).expect(400);
    await get(`from=2026-13-01&to=2026-13-02`).expect(400);
    const longest = await get(`from=2026-09-14&to=${MONDAY}`).expect(200);
    expect(venueOverviewSchema.parse(longest.body).previous).toMatchObject({
      from: "2026-06-14",
      to: "2026-09-13",
      days: 92,
    });
  });
});
