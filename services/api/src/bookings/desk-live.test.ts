import {
  courtSchema,
  deskBookingSchema,
  liveBoardSchema,
  organisationSchema,
  venueSchema,
  type LiveBoard,
} from "@yoorker/contracts";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp, istAt, type TestApp } from "../testing/test-app";

let t: TestApp;
let owner: { userId: string; cookie: string };
let player: { userId: string; cookie: string };
let gateStaff: { userId: string; cookie: string };
let coachStaff: { userId: string; cookie: string };
let outsider: { userId: string; cookie: string };
let venueId: string;
const courts: Record<"turf1" | "turf2" | "turf3" | "turf4", string> = {
  turf1: "",
  turf2: "",
  turf3: "",
  turf4: "",
};
let keys = 0;

// The test clock starts on Monday 14 Dec 2026 at 06:00 IST.
const MONDAY = "2026-12-14";
const MONDAY_6AM = "2026-12-14T00:30:00Z";

const at = (iso: string) => t.clock.set(iso);

const walkIn = async (court: string, start: string, body: Record<string, unknown> = {}) =>
  t
    .http()
    .post(`/venues/${venueId}/bookings`)
    .set("Cookie", owner.cookie)
    .send({
      courtId: court,
      date: MONDAY,
      startsAt: istAt(MONDAY, start),
      minutes: 60,
      playerName: "Rohan Mehta",
      playerPhone: "98111 00042",
      paid: false,
      paymentMode: null,
      idempotencyKey: `live-key-${++keys}`,
      ...body,
    })
    .expect(201)
    .then((res) => deskBookingSchema.parse(res.body));

const board = async (cookie = owner.cookie): Promise<LiveBoard> =>
  liveBoardSchema.parse(
    (await t.http().get(`/venues/${venueId}/live`).set("Cookie", cookie).expect(200)).body,
  );

const court = (live: LiveBoard, id: string) => live.courts.find((c) => c.id === id)!;

beforeAll(async () => {
  t = await createTestApp();
  owner = await t.signIn("9811100401");
  player = await t.signIn("9811100402");
  gateStaff = await t.signIn("9811100403");
  coachStaff = await t.signIn("9811100404");
  outsider = await t.signIn("9811100405");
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
      slug: "green-arena-live",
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
    ["turf3", "Turf 3"],
    ["turf4", "Turf 4"],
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
          windows: [{ opens: "06:00", closes: "23:00" }],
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
  await t
    .http()
    .patch(`/courts/${courts.turf4}`)
    .set("Cookie", owner.cookie)
    .send({ isActive: false })
    .expect(200);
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

describe("live board (TURF-609)", () => {
  it("shows every court right now: in play, free, being booked or unavailable", async () => {
    const playing = await walkIn(courts.turf1, "18:00");
    const later = await walkIn(courts.turf1, "20:00", { playerName: "Late Lions" });
    await t
      .http()
      .post(`/venues/${venueId}/blocks`)
      .set("Cookie", owner.cookie)
      .send({
        courtIds: [courts.turf3],
        from: `${MONDAY}T18:00`,
        to: `${MONDAY}T20:00`,
        reason: "MAINTENANCE",
        note: "Net repair",
      })
      .expect(201);

    at("2026-12-14T12:35:00Z"); // 18:05 IST
    await t
      .http()
      .post(`/venues/${venueId}/bookings/${playing.id}/check-in`)
      .set("Cookie", owner.cookie)
      .send({ paymentMode: "CASH" })
      .expect(200);

    at("2026-12-14T13:28:00Z"); // 18:58 IST
    const hold = await t
      .http()
      .post(`/courts/${courts.turf2}/bookings`)
      .set("Cookie", player.cookie)
      .send({
        date: MONDAY,
        startsAt: istAt(MONDAY, "19:00"),
        minutes: 60,
        idempotencyKey: "live-hold-1",
      })
      .expect(201);

    const before = await board();
    expect(before).toMatchObject({ venueId, timezone: "Asia/Kolkata", date: MONDAY });
    expect(before.courts.map((c) => c.name)).toEqual(["Turf 1", "Turf 2", "Turf 3", "Turf 4"]);
    expect(court(before, courts.turf1)).toMatchObject({
      state: "IN_PLAY",
      until: "2026-12-14T13:30:00.000Z",
      nextFreeAt: "2026-12-14T13:30:00.000Z",
      booking: {
        id: playing.id,
        paymentStatus: "PAID",
        paymentMode: "CASH",
        checkedInAt: "2026-12-14T12:35:00.000Z",
      },
    });
    expect(court(before, courts.turf1).upNext.map((b) => b.id)).toEqual([later.id]);
    expect(court(before, courts.turf2)).toMatchObject({
      state: "FREE",
      until: "2026-12-14T13:30:00.000Z",
      upNext: [{ id: hold.body.id, status: "HELD" }],
    });
    expect(court(before, courts.turf3)).toMatchObject({
      state: "UNAVAILABLE",
      unavailable: "BLOCKED",
      block: { reason: "MAINTENANCE", note: "Net repair" },
      until: "2026-12-14T14:30:00.000Z",
    });
    expect(court(before, courts.turf4)).toMatchObject({
      state: "UNAVAILABLE",
      unavailable: "TURNED_OFF",
      isActive: false,
      nextFreeAt: null,
      day: [],
    });
    expect(court(before, courts.turf1).day.map((s) => s.kind)).toEqual([
      "FREE",
      "BOOKED",
      "FREE",
      "BOOKED",
      "FREE",
    ]);

    at("2026-12-14T13:31:00Z"); // 19:01 IST
    const paying = await board();
    expect(court(paying, courts.turf1)).toMatchObject({
      state: "FREE",
      until: "2026-12-14T14:30:00.000Z",
    });
    expect(court(paying, courts.turf2)).toMatchObject({
      state: "BEING_BOOKED",
      until: "2026-12-14T13:33:00.000Z",
      booking: { id: hold.body.id, status: "HELD", source: "ONLINE" },
    });

    at("2026-12-14T13:34:00Z"); // 19:04 IST
    expect(court(await board(), courts.turf2)).toMatchObject({ state: "FREE", booking: null });
  });

  it("frees the court for a walk-in once a group is marked a no-show", async () => {
    const missed = await walkIn(courts.turf2, "07:00", { playerName: "Missed Mavericks" });
    at("2026-12-14T01:45:00Z"); // 07:15 IST
    expect(court(await board(), courts.turf2)).toMatchObject({
      state: "IN_PLAY",
      booking: { id: missed.id, checkedInAt: null },
    });
    await t
      .http()
      .post(`/venues/${venueId}/bookings/${missed.id}/no-show`)
      .set("Cookie", owner.cookie)
      .send({})
      .expect(200);
    expect(court(await board(), courts.turf2)).toMatchObject({ state: "FREE", booking: null });
  });

  it("says when a closed court opens next", async () => {
    at("2026-12-13T23:30:00Z"); // 05:00 IST
    expect(court(await board(), courts.turf2)).toMatchObject({
      state: "UNAVAILABLE",
      unavailable: "CLOSED",
      until: "2026-12-14T00:30:00.000Z",
    });
    at("2026-12-14T18:00:00Z"); // 23:30 IST
    expect(court(await board(), courts.turf2)).toMatchObject({
      state: "UNAVAILABLE",
      unavailable: "CLOSED",
      until: "2026-12-15T00:30:00.000Z",
    });
  });

  it("is for staff with Check-in or Bookings, who see phone numbers masked", async () => {
    await walkIn(courts.turf1, "09:00", { playerName: "Masked Phone" });
    at("2026-12-14T03:35:00Z"); // 09:05 IST
    const seen = court(await board(gateStaff.cookie), courts.turf1).booking!;
    expect(seen.player).toEqual({
      name: "Masked Phone",
      phone: "+91 98••• ••042",
      phoneMasked: true,
    });
    await t.http().get(`/venues/${venueId}/live`).set("Cookie", coachStaff.cookie).expect(403);
    await t.http().get(`/venues/${venueId}/live`).set("Cookie", outsider.cookie).expect(404);
    await t.http().get(`/venues/${venueId}/live`).expect(401);
  });
});
