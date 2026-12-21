import { sql, type Insertable } from "kysely";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { point } from "./geo";
import {
  PAYMENT_OUTCOMES,
  PAYMENT_PURPOSES,
  PAYMENT_STATES,
  type PaymentState,
  type PaymentTable,
} from "./schema";
import { startTestDatabase, type TestDatabase } from "./testing";

let t: TestDatabase;
let venueId: string;
let courtId: string;
let playerId: string;
let slot = 0;
let ids = 0;

beforeAll(async () => {
  t = await startTestDatabase();
  const org = await t.db
    .insertInto("organisation")
    .values({ name: "Green Arena" })
    .returning("id")
    .executeTakeFirstOrThrow();
  const city = await t.db
    .selectFrom("city")
    .select("id")
    .where("slug", "=", "gurugram")
    .executeTakeFirstOrThrow();
  const venue = await t.db
    .insertInto("venue")
    .values({
      organisation_id: org.id,
      city_id: city.id,
      slug: "green-arena-payments",
      name: "Green Arena",
      address: "Sector 57, Gurugram, Haryana",
      location: point(77.0878, 28.4211),
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  venueId = venue.id;
  const court = await t.db
    .insertInto("court")
    .values({
      venue_id: venue.id,
      name: "Turf 1",
      sports: ["FOOTBALL"],
      surface: "ARTIFICIAL_TURF",
      capacity: 14,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  courtId = court.id;
  const player = await t.db
    .insertInto("app_user")
    .values({ phone: "+919811100056", name: "Rohan Sharma" })
    .returning("id")
    .executeTakeFirstOrThrow();
  playerId = player.id;
});

afterAll(async () => {
  await t?.stop();
});

const range = (from: Date, to: Date) => sql<string>`tstzrange(${from}, ${to}, '[)')`;

function nextHour() {
  slot += 1;
  const from = new Date(Date.UTC(2027, 1, 1) + slot * 3_600_000);
  return { from, to: new Date(from.getTime() + 3_600_000) };
}

async function hold(holdExpiresAt = new Date(Date.now() + 5 * 60_000)) {
  const { from, to } = nextHour();
  const booking = await t.db
    .insertInto("booking")
    .values({
      court_id: courtId,
      during: range(from, to),
      minutes: 60,
      sport: "FOOTBALL",
      source: "ONLINE",
      hold_expires_at: holdExpiresAt,
      player_id: playerId,
      price_paise: 120_000,
      price_source: "HOURLY",
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  return { bookingId: booking.id, from, to };
}

function order(bookingId: string, purpose: "BOOKING" | "SHARE" = "BOOKING") {
  return t.db
    .insertInto("payment_order")
    .values({
      booking_id: bookingId,
      purpose,
      account: "platform",
      razorpay_order_id: `order_Test${++ids}`,
      amount_paise: 120_000,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
}

async function payment(values: Partial<Insertable<PaymentTable>> = {}) {
  const { bookingId } = await hold();
  const { id: orderId } = await order(bookingId);
  return t.db
    .insertInto("payment")
    .values({
      payment_order_id: orderId,
      razorpay_payment_id: `pay_Test${++ids}`,
      state: "AUTHORIZED",
      amount_paise: 120_000,
      ...values,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
}

const capture = (id: string) =>
  t.db
    .updateTable("payment")
    .set({ state: "CAPTURED", captured_at: new Date(), fee_paise: 2_832, tax_paise: 432 })
    .where("id", "=", id)
    .execute();

async function enumValues(type: string): Promise<string[]> {
  const { rows } = await sql<{ v: string }>`
    SELECT unnest(enum_range(NULL::${sql.raw(type)}))::text AS v
  `.execute(t.db);
  return rows.map((r) => r.v);
}

describe("payments (TURF-402)", () => {
  it("keeps TypeScript enum lists in sync with Postgres", async () => {
    expect(await enumValues("payment_purpose")).toEqual([...PAYMENT_PURPOSES]);
    expect(await enumValues("payment_state")).toEqual([...PAYMENT_STATES]);
    expect(await enumValues("payment_outcome")).toEqual([...PAYMENT_OUTCOMES]);
  });

  it("gives a booking one Razorpay order to pay for it, and any number of share orders", async () => {
    const { bookingId } = await hold();
    await order(bookingId);
    await expect(order(bookingId)).rejects.toMatchObject({
      constraint: "payment_order_one_per_booking",
    });
    await order(bookingId, "SHARE");
    await order(bookingId, "SHARE");
  });

  it("refuses an order with no amount or an unnamed account", async () => {
    const { bookingId } = await hold();
    const values = {
      booking_id: bookingId,
      purpose: "BOOKING" as const,
      razorpay_order_id: `order_Test${++ids}`,
    };
    await expect(
      t.db
        .insertInto("payment_order")
        .values({ ...values, account: "platform", amount_paise: 0 })
        .execute(),
    ).rejects.toMatchObject({ constraint: "payment_order_amount_positive" });
    await expect(
      t.db
        .insertInto("payment_order")
        .values({ ...values, account: "Platform Account", amount_paise: 120_000 })
        .execute(),
    ).rejects.toMatchObject({ constraint: "payment_order_account_format" });
  });

  it("records each Razorpay payment once", async () => {
    const { id } = await payment({ razorpay_payment_id: "pay_Once" });
    const row = await t.db
      .selectFrom("payment")
      .select("payment_order_id")
      .where("id", "=", id)
      .executeTakeFirstOrThrow();
    await expect(
      t.db
        .insertInto("payment")
        .values({
          payment_order_id: row.payment_order_id,
          razorpay_payment_id: "pay_Once",
          state: "FAILED",
          amount_paise: 120_000,
        })
        .execute(),
    ).rejects.toMatchObject({ constraint: "payment_razorpay_unique" });
  });

  it("only moves a payment forward: failed can still be authorized, captured is final", async () => {
    const moves: [PaymentState, PaymentState, boolean][] = [
      ["FAILED", "AUTHORIZED", true],
      ["FAILED", "CAPTURED", true],
      ["AUTHORIZED", "CAPTURED", true],
      ["AUTHORIZED", "FAILED", false],
      ["CAPTURED", "AUTHORIZED", false],
      ["CAPTURED", "FAILED", false],
    ];
    for (const [from, to, allowed] of moves) {
      const captured = (state: PaymentState) => (state === "CAPTURED" ? new Date() : null);
      const { id } = await payment({ state: from, captured_at: captured(from) });
      const move = t.db
        .updateTable("payment")
        .set({ state: to, captured_at: captured(to) })
        .where("id", "=", id)
        .execute();
      if (allowed) await move;
      else await expect(move, `${from} → ${to}`).rejects.toMatchObject({ code: "YK003" });
    }
  });

  it("decides a payment's outcome once, and only for captured money", async () => {
    const { id } = await payment();
    await expect(
      t.db.updateTable("payment").set({ outcome: "LATE" }).where("id", "=", id).execute(),
    ).rejects.toMatchObject({ constraint: "payment_outcome_needs_capture" });
    await capture(id);
    await t.db
      .updateTable("payment")
      .set({ outcome: "CONFIRMED_BOOKING" })
      .where("id", "=", id)
      .execute();
    await expect(
      t.db.updateTable("payment").set({ outcome: "DUPLICATE" }).where("id", "=", id).execute(),
    ).rejects.toMatchObject({ code: "YK003" });
  });

  it("never changes a payment's order, id or amount", async () => {
    const { id } = await payment();
    for (const change of [{ razorpay_payment_id: "pay_Other" }, { amount_paise: 1_000 }]) {
      await expect(
        t.db.updateTable("payment").set(change).where("id", "=", id).execute(),
      ).rejects.toMatchObject({ code: "YK003" });
    }
  });

  it("checks capture times and fees against the state and amount", async () => {
    await expect(payment({ state: "CAPTURED" })).rejects.toMatchObject({
      constraint: "payment_captured_at",
    });
    await expect(payment({ captured_at: new Date() })).rejects.toMatchObject({
      constraint: "payment_captured_at",
    });
    await expect(payment({ fee_paise: 120_001 })).rejects.toMatchObject({
      constraint: "payment_fee_within_amount",
    });
    await expect(payment({ fee_paise: 2_000, tax_paise: 2_001 })).rejects.toMatchObject({
      constraint: "payment_fee_within_amount",
    });
  });

  it("keeps a block off a hold that is being paid for, even after its 5 minutes", async () => {
    const stale = new Date(Date.now() - 60_000);
    const plain = await hold(stale);
    await t.db
      .insertInto("blackout")
      .values({ court_id: courtId, during: range(plain.from, plain.to), reason: "MAINTENANCE" })
      .execute();

    const paying = await hold(stale);
    await order(paying.bookingId);
    await expect(
      t.db
        .insertInto("blackout")
        .values({ court_id: courtId, during: range(paying.from, paying.to), reason: "MAINTENANCE" })
        .execute(),
    ).rejects.toMatchObject({ code: "YK002" });
  });

  it("links a ledger entry to the payment it records", async () => {
    const { id } = await payment();
    await capture(id);
    const entry = await t.db.transaction().execute(async (trx) => {
      const row = await trx
        .insertInto("ledger_entry")
        .values({
          kind: "PAYMENT",
          source_key: "payment:pay_Linked",
          venue_id: venueId,
          payment_id: id,
          occurred_at: new Date(),
        })
        .returning("id")
        .executeTakeFirstOrThrow();
      await trx
        .insertInto("ledger_line")
        .values([
          { entry_id: row.id, account: "RAZORPAY_BALANCE", amount_paise: 117_168 },
          { entry_id: row.id, account: "GATEWAY_FEES", amount_paise: 2_832 },
          { entry_id: row.id, account: "VENUE_SALES", amount_paise: -120_000 },
        ])
        .execute();
      return row;
    });
    const linked = await t.db
      .selectFrom("ledger_entry")
      .select("payment_id")
      .where("id", "=", entry.id)
      .executeTakeFirstOrThrow();
    expect(linked.payment_id).toBe(id);
    await expect(
      t.db
        .insertInto("ledger_entry")
        .values({
          kind: "PAYMENT",
          source_key: "payment:pay_Nowhere",
          venue_id: venueId,
          payment_id: "00000000-0000-4000-8000-000000000000",
          occurred_at: new Date(),
        })
        .execute(),
    ).rejects.toMatchObject({ code: "23503" });
  });
});
