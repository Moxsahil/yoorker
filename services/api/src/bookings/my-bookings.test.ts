import {
  bookingSchema,
  courtSchema,
  myBookingsSchema,
  organisationSchema,
  venueSchema,
  type MyBookings,
} from "@yoorker/contracts";
import type { Updateable } from "kysely";
import type { Database } from "@yoorker/db";
import type { PgBoss } from "pg-boss";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { JOBS } from "../jobs/jobs.module";
import { SWEEP_CHECKOUTS } from "../payments/checkout-sweep";
import { createTestApp, istAt, type TestApp } from "../testing/test-app";
import { SWEEP_HOLDS } from "./hold-expiry";

let t: TestApp;
let player: { userId: string; cookie: string };
let rival: { userId: string; cookie: string };
let courtId: string;
let keys = 0;
const ids: Record<string, string> = {};

// Bookings are made at the test clock's start, Monday 14 Dec 2026 06:00 IST, and listed at
// Tuesday 12:00 IST, after some of them have been played.
const MONDAY = "2026-12-14";
const TUESDAY = "2026-12-15";
const WEDNESDAY = "2026-12-16";
const TUESDAY_NOON = istAt(TUESDAY, "12:00");

async function hold(date: string, start: string, cookie = player.cookie): Promise<string> {
  const res = await t
    .http()
    .post(`/courts/${courtId}/bookings`)
    .set("Cookie", cookie)
    .send({ date, startsAt: istAt(date, start), minutes: 60, idempotencyKey: `my-key-${++keys}` })
    .expect(201);
  return bookingSchema.parse(res.body).id;
}

async function move(id: string, ...steps: Updateable<Database["booking"]>[]) {
  for (const step of steps) {
    await t.db.updateTable("booking").set(step).where("id", "=", id).execute();
  }
}

const paid = { status: "CONFIRMED", payment_status: "PAID" } as const;

async function list(
  query: Record<string, string | number>,
  auth: Record<string, string> = { Cookie: player.cookie },
) {
  const res = await t.http().get("/me/bookings").query(query).set(auth).expect(200);
  return myBookingsSchema.parse(res.body);
}

const idsOf = (page: MyBookings) => page.items.map((b) => b.id);

beforeAll(async () => {
  t = await createTestApp();
  const boss = t.app.get<PgBoss>(JOBS);
  // The tests move the clock themselves; a sweep fired by the real minute would race them.
  await boss.unschedule(SWEEP_CHECKOUTS);
  await boss.unschedule(SWEEP_HOLDS);

  const owner = await t.signIn("9811100081");
  player = await t.signInWithGoogle({ subject: "player-tara" });
  rival = await t.signInWithGoogle({ subject: "player-omar" });
  const org = await t
    .http()
    .post("/organisations")
    .set("Cookie", owner.cookie)
    .send({ name: "Kickback Sports" })
    .expect(201);
  const venue = await t
    .http()
    .post(`/organisations/${organisationSchema.parse(org.body).id}/venues`)
    .set("Cookie", owner.cookie)
    .send({
      slug: "kickback-turf-mine",
      name: "Kickback Turf",
      address: "Sector 52, Gurugram, Haryana",
      location: { lat: 28.4357, lng: 77.0729 },
      city: { name: "Gurugram", state: "Haryana" },
      locality: "Sector 52",
    })
    .expect(201);
  const venueId = venueSchema.parse(venue.body).id;
  const court = await t
    .http()
    .post(`/venues/${venueId}/courts`)
    .set("Cookie", owner.cookie)
    .send({ name: "Pitch A", sports: ["FOOTBALL"], surface: "ARTIFICIAL_TURF", capacity: 10 })
    .expect(201);
  courtId = courtSchema.parse(court.body).id;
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
    .send({ basePricePerHourPaise: 140_000, rules: [] })
    .expect(200);
  await t.db
    .insertInto("venue_photo")
    .values({ venue_id: venueId, object_key: "venues/kickback-cover.jpg", position: 0 })
    .execute();

  ids.completed = await hold(MONDAY, "08:00");
  ids.noShow = await hold(MONDAY, "10:00");
  ids.playedUnchecked = await hold(MONDAY, "18:00");
  ids.refunded = await hold(MONDAY, "20:00");
  ids.abandoned = await hold(MONDAY, "21:00");
  ids.expired = await hold(MONDAY, "22:00");
  ids.playingNow = await hold(TUESDAY, "11:30");
  ids.held = await hold(TUESDAY, "18:00");
  ids.lapsed = await hold(TUESDAY, "19:00");
  ids.beingPaid = await hold(TUESDAY, "20:00");
  ids.wednesday = await hold(WEDNESDAY, "07:00");
  ids.rivals = await hold(TUESDAY, "21:00", rival.cookie);

  await t.http().post(`/bookings/${ids.abandoned}/cancel`).set("Cookie", player.cookie).expect(200);
  await t
    .http()
    .post(`/bookings/${ids.beingPaid}/checkout`)
    .set("Cookie", player.cookie)
    .expect(200);

  await move(ids.completed!, paid, { status: "COMPLETED" });
  await move(ids.noShow!, paid, { status: "NO_SHOW" });
  await move(ids.playedUnchecked!, paid);
  await move(ids.refunded!, paid, { status: "CANCELLED", payment_status: "REFUNDED" });
  await move(ids.expired!, { status: "EXPIRED" });
  await move(ids.playingNow!, paid);
  await move(ids.held!, { hold_expires_at: new Date(Date.parse(TUESDAY_NOON) + 3 * 60_000) });
  await move(ids.lapsed!, { hold_expires_at: new Date(Date.parse(TUESDAY_NOON) - 60_000) });
  await move(ids.beingPaid!, { hold_expires_at: new Date(Date.parse(TUESDAY_NOON) - 60_000) });
  await move(ids.wednesday!, paid);
  await move(ids.rivals!, paid);

  t.clock.set(TUESDAY_NOON);
});

afterAll(async () => {
  await t?.close();
});

describe("a player's own bookings (GET /me/bookings)", () => {
  it("lists upcoming bookings soonest first: playing now, live holds, being paid, confirmed", async () => {
    const page = await list({ when: "upcoming" });
    expect(idsOf(page)).toEqual([ids.playingNow, ids.held, ids.beingPaid, ids.wednesday]);
    expect(page.nextCursor).toBeNull();
    expect(page.items.map((b) => b.status)).toEqual(["CONFIRMED", "HELD", "HELD", "CONFIRMED"]);
  });

  it("lists past bookings newest first, with real cancellations but no abandoned checkouts", async () => {
    const page = await list({ when: "past" });
    expect(idsOf(page)).toEqual([ids.refunded, ids.playedUnchecked, ids.noShow, ids.completed]);
    expect(page.items.map((b) => [b.status, b.paymentStatus])).toEqual([
      ["CANCELLED", "REFUNDED"],
      ["CONFIRMED", "PAID"],
      ["NO_SHOW", "PAID"],
      ["COMPLETED", "PAID"],
    ]);
  });

  it("shows upcoming by default, with what a booking card needs", async () => {
    const page = await list({});
    const held = page.items.find((b) => b.id === ids.held);
    expect(held).toMatchObject({
      courtId,
      courtName: "Pitch A",
      date: TUESDAY,
      start: "18:00",
      end: "19:00",
      minutes: 60,
      sport: "FOOTBALL",
      status: "HELD",
      paymentStatus: "NOT_PAID",
      pricePaise: 140_000,
      holdExpiresAt: "2026-12-15T06:33:00.000Z",
      venue: {
        slug: "kickback-turf-mine",
        name: "Kickback Turf",
        locality: "Sector 52",
        city: "Gurugram",
        photo: "https://photos.example.com/venues/kickback-cover.jpg",
      },
    });
    expect(held?.reference).toMatch(/^BK-\d{5}$/);
  });

  it("pages with a cursor, in order, without repeats", async () => {
    const first = await list({ when: "past", limit: 3 });
    expect(idsOf(first)).toEqual([ids.refunded, ids.playedUnchecked, ids.noShow]);
    expect(first.nextCursor).not.toBeNull();
    const second = await list({ when: "past", limit: 3, cursor: first.nextCursor! });
    expect(idsOf(second)).toEqual([ids.completed]);
    expect(second.nextCursor).toBeNull();
  });

  it("never shows another player's bookings", async () => {
    const theirs = await list({ when: "upcoming" }, { Cookie: rival.cookie });
    expect(idsOf(theirs)).toEqual([ids.rivals]);
    const all = [
      ...(await list({ when: "upcoming" })).items,
      ...(await list({ when: "past" })).items,
    ];
    expect(all.map((b) => b.id)).not.toContain(ids.rivals);
  });

  it("shows the app the same list with its token", async () => {
    const app = await t.signInToApp({ subject: "player-tara" });
    expect(app.userId).toBe(player.userId);
    const page = await list({ when: "upcoming" }, { Authorization: `Bearer ${app.token}` });
    expect(idsOf(page)).toEqual([ids.playingNow, ids.held, ids.beingPaid, ids.wednesday]);
  });

  it("needs sign-in, a known view and a valid cursor", async () => {
    await t.http().get("/me/bookings").expect(401);
    await t.http().get("/me/bookings?when=today").set("Cookie", player.cookie).expect(400);
    await t.http().get("/me/bookings?limit=51").set("Cookie", player.cookie).expect(400);
    const res = await t
      .http()
      .get("/me/bookings?cursor=bm90LWEtY3Vyc29y")
      .set("Cookie", player.cookie)
      .expect(400);
    expect(res.body.message).toBe("That page link has expired. Search again.");
  });
});
