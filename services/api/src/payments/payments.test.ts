import {
  bookingCalendarSchema,
  bookingSchema,
  checkoutSchema,
  courtSchema,
  courtSlotsSchema,
  organisationSchema,
  venueSchema,
  type Booking,
} from "@yoorker/contracts";
import type { PgBoss } from "pg-boss";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { HoldExpiry, SWEEP_HOLDS } from "../bookings/hold-expiry";
import { JOBS } from "../jobs/jobs.module";
import { createTestApp, istAt, type TestApp } from "../testing/test-app";
import { CheckoutSweep, SWEEP_CHECKOUTS } from "./checkout-sweep";
import { PaymentsService } from "./payments.service";
import { RazorpayError } from "./razorpay";

type User = { userId: string; cookie: string };

let t: TestApp;
let owner: User;
let player: User;
let rival: User;
let venueId: string;
let courtId: string;
let schedules: [string, string][] = [];
let keys = 0;

// The test clock starts on Monday 14 Dec 2026 at 06:00 IST.
const START = Date.parse("2026-12-14T00:30:00Z");
const TUESDAY = "2026-12-15";
const WEDNESDAY = "2026-12-16";
const PRICE = 120_000;

const minutesIn = (minutes: number) => new Date(START + minutes * 60_000);
const later = (minutes: number) => t.clock.set(minutesIn(minutes));

async function hold(date: string, start: string, who: User = player): Promise<Booking> {
  const res = await t
    .http()
    .post(`/courts/${courtId}/bookings`)
    .set("Cookie", who.cookie)
    .send({ date, startsAt: istAt(date, start), minutes: 60, idempotencyKey: `pay-key-${++keys}` });
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return bookingSchema.parse(res.body);
}

const checkout = (bookingId: string, who: User = player) =>
  t.http().post(`/bookings/${bookingId}/checkout`).set("Cookie", who.cookie);

const verify = (bookingId: string, body: object, who: User = player) =>
  t.http().post(`/bookings/${bookingId}/checkout/verify`).set("Cookie", who.cookie).send(body);

async function started(bookingId: string) {
  return checkoutSchema.parse((await checkout(bookingId).expect(200)).body);
}

async function booking(id: string): Promise<Booking> {
  const res = await t.http().get(`/bookings/${id}`).set("Cookie", player.cookie).expect(200);
  return bookingSchema.parse(res.body);
}

function paymentRow(razorpayPaymentId: string) {
  return t.db
    .selectFrom("payment")
    .select(["id", "state", "outcome", "method", "amount_paise", "fee_paise", "tax_paise"])
    .where("razorpay_payment_id", "=", razorpayPaymentId)
    .executeTakeFirst();
}

async function ledgerFor(bookingId: string) {
  const entries = await t.db
    .selectFrom("ledger_entry")
    .select(["id", "kind", "source_key", "payment_id"])
    .where("booking_id", "=", bookingId)
    .orderBy("id")
    .execute();
  return Promise.all(
    entries.map(async (entry) => {
      const lines = await t.db
        .selectFrom("ledger_line")
        .select(["account", "amount_paise"])
        .where("entry_id", "=", entry.id)
        .execute();
      return {
        kind: entry.kind,
        sourceKey: entry.source_key,
        paymentId: entry.payment_id,
        lines: Object.fromEntries(lines.map((l) => [l.account, Number(l.amount_paise)])),
      };
    }),
  );
}

async function slotStatus(date: string, start: string) {
  const res = await t
    .http()
    .get(`/courts/${courtId}/slots`)
    .query({ date, minutes: 60 })
    .expect(200);
  return courtSlotsSchema.parse(res.body).slots.find((s) => s.startsAt === istAt(date, start))
    ?.status;
}

const sweep = () => t.app.get(CheckoutSweep).sweep();

beforeAll(async () => {
  t = await createTestApp();
  const boss = t.app.get<PgBoss>(JOBS);
  schedules = (await boss.getSchedules()).map((s) => [s.name, s.cron]);
  // The tests move the clock themselves; a sweep fired by the real minute would race them.
  await boss.unschedule(SWEEP_CHECKOUTS);
  await boss.unschedule(SWEEP_HOLDS);

  owner = await t.signIn("9811100071");
  player = await t.signInWithGoogle({ subject: "player-aisha" });
  rival = await t.signInWithGoogle({ subject: "player-vikram" });
  const org = await t
    .http()
    .post("/organisations")
    .set("Cookie", owner.cookie)
    .send({ name: "Green Arena" })
    .expect(201);
  const venue = await t
    .http()
    .post(`/organisations/${organisationSchema.parse(org.body).id}/venues`)
    .set("Cookie", owner.cookie)
    .send({
      slug: "green-arena-payments",
      name: "Green Arena",
      address: "Sector 57, Gurugram, Haryana",
      location: { lat: 28.4211, lng: 77.0878 },
      city: { name: "Gurugram", state: "Haryana" },
    })
    .expect(201);
  venueId = venueSchema.parse(venue.body).id;
  const court = await t
    .http()
    .post(`/venues/${venueId}/courts`)
    .set("Cookie", owner.cookie)
    .send({ name: "Turf 1", sports: ["FOOTBALL"], surface: "ARTIFICIAL_TURF", capacity: 14 })
    .expect(201);
  courtId = courtSchema.parse(court.body).id;
  await t
    .http()
    .put(`/courts/${courtId}/schedule`)
    .set("Cookie", owner.cookie)
    .send({
      startStepMinutes: 60,
      durations: [{ minutes: 60 }],
      days: [1, 2, 3, 4, 5].map((weekday) => ({
        weekday,
        windows: [{ opens: "06:00", closes: "23:00" }],
      })),
    })
    .expect(200);
  await t
    .http()
    .put(`/courts/${courtId}/prices`)
    .set("Cookie", owner.cookie)
    .send({ basePricePerHourPaise: PRICE, rules: [] })
    .expect(200);
});

afterAll(async () => {
  await t?.close();
});

beforeEach(() => {
  t.clock.set(minutesIn(0));
  t.razorpay.enabled = true;
  t.razorpay.down = null;
});

describe("starting a payment (TURF-402)", () => {
  it("makes one Razorpay order for the hold's price and gives the hold 5 fresh minutes", async () => {
    const held = await hold(TUESDAY, "07:00");
    later(3);
    const first = await started(held.id);
    expect(first).toEqual({
      keyId: t.razorpay.keyId,
      testMode: true,
      orderId: expect.stringMatching(/^order_/),
      amountPaise: PRICE,
      currency: "INR",
      reference: held.reference,
      holdExpiresAt: minutesIn(8).toISOString(),
      prefill: { name: "Test Player", email: "player-aisha@example.com", contact: null },
    });
    expect(t.razorpay.orders.get(first.orderId)).toEqual({
      amountPaise: PRICE,
      receipt: held.reference,
      notes: { bookingId: held.id },
    });

    const orders = t.razorpay.orders.size;
    later(5);
    expect(await started(held.id)).toEqual(first);
    expect(t.razorpay.orders.size).toBe(orders);
    expect((await booking(held.id)).holdExpiresAt).toBe(minutesIn(8).toISOString());
  });

  it("lets only the booking's player pay for it", async () => {
    const held = await hold(TUESDAY, "08:00");
    await checkout(held.id, rival).expect(404);
    await checkout(held.id, owner).expect(404);
    await t.http().post(`/bookings/${held.id}/checkout`).expect(401);
    await checkout("6b0f6f5e-6a51-4c55-9a3b-1f1d1b9d0c11").expect(404);
  });

  it("refuses a hold whose 5 minutes ran out, and a cancelled booking", async () => {
    const stale = await hold(TUESDAY, "09:00");
    later(6);
    const ranOut = await checkout(stale.id).expect(409);
    expect(ranOut.body.message).toBe("Your 5 minutes ran out. Pick the time again.");

    const cancelled = await hold(TUESDAY, "10:00");
    await t
      .http()
      .post(`/bookings/${cancelled.id}/cancel`)
      .set("Cookie", player.cookie)
      .expect(200);
    const notHeld = await checkout(cancelled.id).expect(409);
    expect(notHeld.body.message).toBe("This booking isn't waiting for payment");
  });

  it("refuses a booking with nothing to pay", async () => {
    const free = await hold(TUESDAY, "11:00");
    await t.db.updateTable("booking").set({ price_paise: 0 }).where("id", "=", free.id).execute();
    const res = await checkout(free.id).expect(409);
    expect(res.body.message).toBe("This booking has nothing to pay");
  });

  it("answers 503 when Razorpay can't be reached, and keeps the hold for a retry", async () => {
    const held = await hold(TUESDAY, "12:00");
    t.razorpay.failNext("createOrder", "unavailable");
    const res = await checkout(held.id).expect(503);
    expect(res.body.message).toBe("Couldn't start the payment. Try again.");
    expect(await booking(held.id)).toMatchObject({
      status: "HELD",
      holdExpiresAt: held.holdExpiresAt,
    });
    await checkout(held.id).expect(200);
  });

  it("reports Razorpay refusing our keys as a server error", async () => {
    const held = await hold(TUESDAY, "13:00");
    const reported = t.errors.reports.length;
    t.razorpay.failNext("createOrder", "rejected");
    await checkout(held.id).expect(500);
    expect(t.errors.reports.slice(reported).map((r) => r.error)).toEqual([
      expect.any(RazorpayError),
    ]);
  });

  it("answers 503 while online payment is switched off", async () => {
    const held = await hold(TUESDAY, "14:00");
    t.razorpay.enabled = false;
    const res = await checkout(held.id).expect(503);
    expect(res.body.message).toBe("Online payment isn't switched on");
    await verify(held.id, {
      razorpayOrderId: "order_Q1w2E3r4T5y6U7",
      razorpayPaymentId: "pay_A1s2D3f4G5h6J7",
      razorpaySignature: "0".repeat(64),
    }).expect(503);
  });

  it("gives parallel Pay taps the same order", async () => {
    const held = await hold(TUESDAY, "15:00");
    const answers = await Promise.all(Array.from({ length: 6 }, () => checkout(held.id)));
    expect(answers.map((a) => a.status)).toEqual(Array(6).fill(200));
    expect(new Set(answers.map((a) => checkoutSchema.parse(a.body).orderId)).size).toBe(1);
    const orders = await t.db
      .selectFrom("payment_order")
      .select("razorpay_order_id")
      .where("booking_id", "=", held.id)
      .execute();
    expect(orders).toEqual([{ razorpay_order_id: checkoutSchema.parse(answers[0]!.body).orderId }]);
  });
});

describe("confirming a payment (TURF-402)", () => {
  it("confirms the booking and records the money once the checkout result checks out", async () => {
    const held = await hold(TUESDAY, "16:00");
    const { orderId } = await started(held.id);
    const result = t.razorpay.pay(orderId);
    const res = await verify(held.id, result).expect(200);
    expect(bookingSchema.parse(res.body)).toMatchObject({
      id: held.id,
      status: "CONFIRMED",
      paymentStatus: "PAID",
    });

    const row = await paymentRow(result.razorpayPaymentId);
    expect(row).toMatchObject({
      state: "CAPTURED",
      outcome: "CONFIRMED_BOOKING",
      method: "upi",
      amount_paise: PRICE,
      fee_paise: 2_832,
      tax_paise: 432,
    });
    expect(await ledgerFor(held.id)).toEqual([
      {
        kind: "PAYMENT",
        sourceKey: `payment:${result.razorpayPaymentId}`,
        paymentId: row!.id,
        lines: { RAZORPAY_BALANCE: 117_168, GATEWAY_FEES: 2_832, VENUE_SALES: -120_000 },
      },
    ]);
    const again = await checkout(held.id).expect(409);
    expect(again.body.message).toBe("This booking isn't waiting for payment");
  });

  it("ignores a replayed checkout result", async () => {
    const held = await hold(TUESDAY, "17:00");
    const { orderId } = await started(held.id);
    const result = t.razorpay.pay(orderId);
    await verify(held.id, result).expect(200);
    const replays = await Promise.all([1, 2, 3].map(() => verify(held.id, result)));
    expect(replays.map((r) => bookingSchema.parse(r.body).status)).toEqual([
      "CONFIRMED",
      "CONFIRMED",
      "CONFIRMED",
    ]);
    expect(await ledgerFor(held.id)).toHaveLength(1);
  });

  it("refuses a forged or mismatched checkout result", async () => {
    const held = await hold(TUESDAY, "18:00");
    const other = await hold(TUESDAY, "19:00");
    await verify(held.id, {
      razorpayOrderId: "order_Q1w2E3r4T5y6U7",
      razorpayPaymentId: "pay_A1s2D3f4G5h6J7",
      razorpaySignature: "0".repeat(64),
    }).expect(409);

    const { orderId } = await started(held.id);
    const { orderId: otherOrderId } = await started(other.id);
    const paid = t.razorpay.pay(orderId);
    const paidElsewhere = t.razorpay.pay(otherOrderId);
    const fetches = t.razorpay.calls.filter((c) => c === "fetchPayment").length;

    const forged = [
      { ...paid, razorpaySignature: "a".repeat(64) },
      { ...paid, razorpayPaymentId: paidElsewhere.razorpayPaymentId },
      paidElsewhere,
    ];
    for (const body of forged) {
      const res = await verify(held.id, body).expect(400);
      expect(res.body.message).toBe("We couldn't verify that payment");
    }
    await verify(held.id, { ...paid, razorpaySignature: "not hex" }).expect(400);
    await verify(held.id, paid, rival).expect(404);

    expect(t.razorpay.calls.filter((c) => c === "fetchPayment").length).toBe(fetches);
    expect(await paymentRow(paid.razorpayPaymentId)).toBeUndefined();
    expect((await booking(held.id)).status).toBe("HELD");
  });

  it("waits for a payment Razorpay has only authorized", async () => {
    const held = await hold(TUESDAY, "20:00");
    const { orderId } = await started(held.id);
    const result = t.razorpay.pay(orderId, "authorized");
    const res = await verify(held.id, result).expect(200);
    expect(bookingSchema.parse(res.body).status).toBe("HELD");
    expect(await paymentRow(result.razorpayPaymentId)).toMatchObject({
      state: "AUTHORIZED",
      outcome: null,
      fee_paise: null,
    });
    expect(await ledgerFor(held.id)).toEqual([]);

    t.razorpay.setStatus(result.razorpayPaymentId, "captured");
    await verify(held.id, result).expect(200);
    expect(await booking(held.id)).toMatchObject({ status: "CONFIRMED", paymentStatus: "PAID" });
  });

  it("confirms a payment Razorpay first reported as failed, then authorized late", async () => {
    const held = await hold(TUESDAY, "21:00");
    const { orderId } = await started(held.id);
    const result = t.razorpay.pay(orderId, "failed");
    await verify(held.id, result).expect(200);
    expect(await paymentRow(result.razorpayPaymentId)).toMatchObject({ state: "FAILED" });

    t.razorpay.setStatus(result.razorpayPaymentId, "captured");
    await verify(held.id, result).expect(200);
    expect(await paymentRow(result.razorpayPaymentId)).toMatchObject({
      state: "CAPTURED",
      outcome: "CONFIRMED_BOOKING",
    });
    expect((await booking(held.id)).status).toBe("CONFIRMED");
  });

  it("never moves a payment back when an older answer arrives late", async () => {
    const held = await hold(TUESDAY, "22:00");
    const { orderId } = await started(held.id);
    const result = t.razorpay.pay(orderId);
    await verify(held.id, result).expect(200);
    const stale = { ...t.razorpay.payments.get(result.razorpayPaymentId)! };
    const payments = t.app.get(PaymentsService);
    for (const status of ["authorized", "failed"] as const) {
      await payments.settle({ ...stale, status, captured: false, fee: null }, minutesIn(1));
    }
    expect(await paymentRow(result.razorpayPaymentId)).toMatchObject({
      state: "CAPTURED",
      outcome: "CONFIRMED_BOOKING",
    });
  });

  it("settles a payment once when the checkout result and the sweep race", async () => {
    const held = await hold(WEDNESDAY, "07:00");
    const { orderId } = await started(held.id);
    const result = t.razorpay.pay(orderId);
    const payment = t.razorpay.payments.get(result.razorpayPaymentId)!;
    const payments = t.app.get(PaymentsService);
    const outcomes = await Promise.all([
      ...[1, 2, 3, 4].map(() => verify(held.id, result).then((r) => r.status)),
      ...[1, 2, 3, 4].map(() => payments.settle(payment, minutesIn(1))),
    ]);
    expect(outcomes).toEqual([200, 200, 200, 200, ...Array(4).fill("CONFIRMED_BOOKING")]);
    expect(await ledgerFor(held.id)).toHaveLength(1);
  });

  it("owes back a second payment on the same order", async () => {
    const held = await hold(WEDNESDAY, "08:00");
    const { orderId } = await started(held.id);
    const first = t.razorpay.pay(orderId);
    const second = t.razorpay.pay(orderId);
    await verify(held.id, first).expect(200);
    const res = await verify(held.id, second).expect(200);
    expect(bookingSchema.parse(res.body)).toMatchObject({
      status: "CONFIRMED",
      paymentStatus: "PAID",
    });
    expect(await paymentRow(second.razorpayPaymentId)).toMatchObject({ outcome: "DUPLICATE" });
    expect((await ledgerFor(held.id)).map((e) => e.lines)).toEqual([
      { RAZORPAY_BALANCE: 117_168, GATEWAY_FEES: 2_832, VENUE_SALES: -120_000 },
      { RAZORPAY_BALANCE: 117_168, GATEWAY_FEES: 2_832, PAYMENTS_TO_RETURN: -120_000 },
    ]);
  });

  it("owes back a payment that lands after the hold was let go", async () => {
    const held = await hold(WEDNESDAY, "09:00");
    const { orderId } = await started(held.id);
    later(6);
    await sweep();
    expect((await booking(held.id)).status).toBe("EXPIRED");
    const taken = await hold(WEDNESDAY, "09:00", rival);

    const result = t.razorpay.pay(orderId);
    const res = await verify(held.id, result).expect(200);
    expect(bookingSchema.parse(res.body)).toMatchObject({
      status: "EXPIRED",
      paymentStatus: "NOT_PAID",
    });
    expect(await paymentRow(result.razorpayPaymentId)).toMatchObject({ outcome: "LATE" });
    expect((await ledgerFor(held.id)).map((e) => e.lines)).toEqual([
      { RAZORPAY_BALANCE: 117_168, GATEWAY_FEES: 2_832, PAYMENTS_TO_RETURN: -120_000 },
    ]);
    expect(
      (await t.http().get(`/bookings/${taken.id}`).set("Cookie", rival.cookie).expect(200)).body
        .status,
    ).toBe("HELD");
  });
});

describe("holds that run out while being paid for (TURF-402)", () => {
  it("keeps a paying hold's time past its 5 minutes until the checkout sweep lets it go", async () => {
    const held = await hold(WEDNESDAY, "10:00");
    await started(held.id);
    later(6);
    await t.app.get(HoldExpiry).sweep();
    expect((await booking(held.id)).status).toBe("HELD");
    expect(await slotStatus(WEDNESDAY, "10:00")).toBe("HELD");
    const calendar = await t
      .http()
      .get(`/venues/${venueId}/bookings/calendar`)
      .query({ from: WEDNESDAY })
      .set("Cookie", owner.cookie)
      .expect(200);
    expect(bookingCalendarSchema.parse(calendar.body).bookings.map((b) => b.id)).toContain(held.id);
    const taken = await t
      .http()
      .post(`/courts/${courtId}/bookings`)
      .set("Cookie", rival.cookie)
      .send({
        date: WEDNESDAY,
        startsAt: istAt(WEDNESDAY, "10:00"),
        minutes: 60,
        idempotencyKey: `pay-key-${++keys}`,
      })
      .expect(409);
    expect(taken.body.message).toBe("Just taken. Pick another time.");

    await sweep();
    expect((await booking(held.id)).status).toBe("EXPIRED");
    expect(await slotStatus(WEDNESDAY, "10:00")).toBe("FREE");
    await hold(WEDNESDAY, "10:00", rival);
  });

  it("confirms a hold the player paid for but never came back to", async () => {
    const held = await hold(WEDNESDAY, "11:00");
    const { orderId } = await started(held.id);
    t.razorpay.pay(orderId);
    later(6);
    await sweep();
    expect(await booking(held.id)).toMatchObject({ status: "CONFIRMED", paymentStatus: "PAID" });
    expect(await ledgerFor(held.id)).toHaveLength(1);
  });

  it("waits for an approved payment, up to 10 minutes past the hold", async () => {
    const held = await hold(WEDNESDAY, "12:00");
    const { orderId } = await started(held.id);
    t.razorpay.pay(orderId, "authorized");
    later(14);
    await sweep();
    expect((await booking(held.id)).status).toBe("HELD");
    later(15);
    await sweep();
    expect((await booking(held.id)).status).toBe("EXPIRED");
  });

  it("waits while Razorpay can't answer, then lets the hold go", async () => {
    const held = await hold(WEDNESDAY, "13:00");
    await started(held.id);
    t.razorpay.down = "unavailable";
    later(6);
    await sweep();
    expect((await booking(held.id)).status).toBe("HELD");
    later(15);
    await sweep();
    expect((await booking(held.id)).status).toBe("EXPIRED");
  });

  it("runs the checkout sweep every minute from the job queue", async () => {
    expect(schedules).toContainEqual([SWEEP_CHECKOUTS, "* * * * *"]);
    const held = await hold(WEDNESDAY, "14:00");
    await started(held.id);
    later(6);
    await t.app.get<PgBoss>(JOBS).send(SWEEP_CHECKOUTS);
    await expect
      .poll(async () => (await booking(held.id)).status, { timeout: 15_000, interval: 250 })
      .toBe("EXPIRED");
  });
});
