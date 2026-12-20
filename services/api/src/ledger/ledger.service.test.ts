import { point } from "@yoorker/db";
import { startTestDatabase, type TestDatabase } from "@yoorker/db/testing";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entriesFor, ledgerEvent } from "../testing/ledger-events";
import { LedgerConflictError, LedgerService } from "./ledger.service";
import {
  bookingPaidOnline,
  deskPaid,
  emptyBalances,
  LedgerError,
  trialBalance,
  type LedgerLine,
} from "./postings";

let t: TestDatabase;
let ledger: LedgerService;
let next = 0;

beforeAll(async () => {
  t = await startTestDatabase();
  ledger = new LedgerService(t.db);
});

afterAll(async () => {
  await t?.stop();
});

async function newVenue() {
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
      slug: `green-arena-ledger-${++next}`,
      name: "Green Arena",
      address: "Sector 57, Gurugram, Haryana",
      location: point(77.0878, 28.4211),
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  return venue.id;
}

const AT = new Date("2026-12-21T13:30:00Z");
const PAID = bookingPaidOnline({ amountPaise: 132_000, feePaise: 2_600 });

const post = (venueId: string, sourceKey: string, lines: readonly LedgerLine[] = PAID) =>
  t.db
    .transaction()
    .execute((trx) =>
      ledger.post(trx, { kind: "PAYMENT", sourceKey, venueId, occurredAt: AT, lines }),
    );

async function lineCount(entryId: string) {
  const row = await t.db
    .selectFrom("ledger_line")
    .select((eb) => eb.fn.countAll<string>().as("n"))
    .where("entry_id", "=", entryId)
    .executeTakeFirstOrThrow();
  return Number(row.n);
}

describe("LedgerService", () => {
  it("posts an entry and reads it back as balances", async () => {
    const venueId = await newVenue();
    const posted = await post(venueId, "payment:pay_Read1");
    expect(posted.created).toBe(true);
    expect(await ledger.balances(venueId)).toEqual({
      ...emptyBalances(),
      RAZORPAY_BALANCE: 129_400,
      GATEWAY_FEES: 2_600,
      VENUE_SALES: -132_000,
    });
  });

  it("treats the same event posted again as a no-op", async () => {
    const venueId = await newVenue();
    const first = await post(venueId, "payment:pay_Again1");
    const again = await post(venueId, "payment:pay_Again1");
    expect(again).toEqual({ id: first.id, created: false });
    expect(await lineCount(first.id)).toBe(3);
    expect((await ledger.balances(venueId)).VENUE_SALES).toBe(-132_000);
  });

  it("refuses a source key reused for different money", async () => {
    const venueId = await newVenue();
    await post(venueId, "payment:pay_Reuse1");
    await expect(
      post(venueId, "payment:pay_Reuse1", bookingPaidOnline({ amountPaise: 132_000, feePaise: 0 })),
    ).rejects.toBeInstanceOf(LedgerConflictError);
    const other = await newVenue();
    await expect(post(other, "payment:pay_Reuse1")).rejects.toBeInstanceOf(LedgerConflictError);
  });

  it("writes one entry when the same event arrives ten times at once", async () => {
    const venueId = await newVenue();
    const results = await Promise.all(
      Array.from({ length: 10 }, () => post(venueId, "payment:pay_Burst1")),
    );
    expect(results.filter((r) => r.created)).toHaveLength(1);
    expect(new Set(results.map((r) => r.id)).size).toBe(1);
    expect((await ledger.balances(venueId)).RAZORPAY_BALANCE).toBe(129_400);
  });

  it("checks an entry before it reaches the database", async () => {
    const venueId = await newVenue();
    await expect(
      post(venueId, "payment:pay_Bad1", [
        { account: "RAZORPAY_BALANCE", amountPaise: 100 },
        { account: "VENUE_SALES", amountPaise: -90 },
      ]),
    ).rejects.toBeInstanceOf(LedgerError);
  });

  it("rolls the entry back with the transaction that posted it", async () => {
    const venueId = await newVenue();
    await expect(
      t.db.transaction().execute(async (trx) => {
        await ledger.post(trx, {
          kind: "PAYMENT",
          sourceKey: "payment:pay_Rollback1",
          venueId,
          occurredAt: AT,
          lines: PAID,
        });
        throw new Error("the booking update failed");
      }),
    ).rejects.toThrow("the booking update failed");
    expect(await ledger.balances(venueId)).toEqual(emptyBalances());
  });

  it("reverses an entry once, bringing its accounts back to zero", async () => {
    const venueId = await newVenue();
    const { id } = await post(venueId, "payment:pay_Undo1");
    const reverse = (sourceKey: string) =>
      t.db.transaction().execute((trx) => ledger.reverse(trx, id, { sourceKey, occurredAt: AT }));

    const reversal = await reverse("reversal:pay_Undo1");
    expect(reversal.created).toBe(true);
    expect(await ledger.balances(venueId)).toEqual(emptyBalances());
    expect(await reverse("reversal:pay_Undo1")).toEqual({ id: reversal.id, created: false });
    await expect(reverse("reversal:pay_Undo1-b")).rejects.toThrow(/already reversed/);
    await expect(
      t.db
        .transaction()
        .execute((trx) =>
          ledger.reverse(trx, reversal.id, { sourceKey: "reversal:twice", occurredAt: AT }),
        ),
    ).rejects.toThrow(/is a reversal/);
  });

  it("reads balances for a period by when the money moved", async () => {
    const venueId = await newVenue();
    const day = (d: string) => new Date(`2026-12-${d}T10:00:00+05:30`);
    for (const [d, price] of [
      ["21", 100_000],
      ["22", 120_000],
      ["23", 80_000],
    ] as const) {
      await t.db.transaction().execute((trx) =>
        ledger.post(trx, {
          kind: "DESK_PAYMENT",
          sourceKey: `desk:period-${venueId}-${d}`,
          venueId,
          occurredAt: day(d),
          lines: deskPaid({ pricePaise: price, discountPaise: 0 }),
        }),
      );
    }
    const middle = await ledger.balances(venueId, { from: day("22"), to: day("23") });
    expect(middle.COLLECTED_AT_VENUE).toBe(120_000);
    expect((await ledger.balances(venueId)).COLLECTED_AT_VENUE).toBe(300_000);
  });

  it("keeps the stored books equal to the posting rules for any mix of events", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(ledgerEvent, { minLength: 1, maxLength: 12 }), async (events) => {
        const venueId = await newVenue();
        const entries = events.flatMap(entriesFor);
        let n = 0;
        for (const lines of entries) {
          await t.db.transaction().execute((trx) =>
            ledger.post(trx, {
              kind: "PAYMENT",
              sourceKey: `event:${venueId}-${++n}`,
              venueId,
              occurredAt: AT,
              lines,
            }),
          );
        }
        const stored = await ledger.balances(venueId);
        expect(stored).toEqual(trialBalance(entries));
        expect(Object.values(stored).reduce((a, b) => a + b, 0)).toBe(0);
      }),
      { numRuns: 25 },
    );
  });
});
