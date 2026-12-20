import { sql, type Insertable, type Kysely } from "kysely";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { point } from "./geo";
import {
  LEDGER_ACCOUNTS,
  LEDGER_KINDS,
  type Database,
  type LedgerAccount,
  type LedgerEntryTable,
} from "./schema";
import { startTestDatabase, type TestDatabase } from "./testing";

let t: TestDatabase;
let venueId: string;
let next = 0;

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
      slug: "green-arena-ledger",
      name: "Green Arena",
      address: "Sector 57, Gurugram, Haryana",
      location: point(77.0878, 28.4211),
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  venueId = venue.id;
});

afterAll(async () => {
  await t?.stop();
});

type Line = [LedgerAccount, number];
type EntryValues = Partial<Insertable<LedgerEntryTable>>;

const PAID: Line[] = [
  ["RAZORPAY_BALANCE", 129_400],
  ["GATEWAY_FEES", 2_600],
  ["VENUE_SALES", -132_000],
];

async function addEntry(db: Kysely<Database>, lines: Line[], values: EntryValues = {}) {
  const entry = await db
    .insertInto("ledger_entry")
    .values({
      kind: "PAYMENT",
      source_key: `test:${++next}`,
      venue_id: venueId,
      occurred_at: new Date("2026-12-21T13:30:00Z"),
      ...values,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  if (lines.length > 0) {
    await db
      .insertInto("ledger_line")
      .values(
        lines.map(([account, amount]) => ({
          entry_id: entry.id,
          account,
          amount_paise: amount,
        })),
      )
      .execute();
  }
  return entry.id;
}

const post = (lines: Line[], values: EntryValues = {}) =>
  t.db.transaction().execute((trx) => addEntry(trx, lines, values));

async function linesOf(entryId: string) {
  const rows = await t.db
    .selectFrom("ledger_line")
    .select(["account", "amount_paise"])
    .where("entry_id", "=", entryId)
    .orderBy("id")
    .execute();
  return rows.map((r) => [r.account, Number(r.amount_paise)]);
}

async function entryCount(sourceKey: string) {
  const row = await t.db
    .selectFrom("ledger_entry")
    .select((eb) => eb.fn.countAll<string>().as("n"))
    .where("source_key", "=", sourceKey)
    .executeTakeFirstOrThrow();
  return Number(row.n);
}

async function enumValues(type: string): Promise<string[]> {
  const { rows } = await sql<{ v: string }>`
    SELECT unnest(enum_range(NULL::${sql.raw(type)}))::text AS v
  `.execute(t.db);
  return rows.map((r) => r.v);
}

describe("ledger", () => {
  it("keeps TypeScript enum lists in sync with Postgres", async () => {
    expect(await enumValues("ledger_kind")).toEqual([...LEDGER_KINDS]);
    expect(await enumValues("ledger_account")).toEqual([...LEDGER_ACCOUNTS]);
  });

  it("commits an entry whose lines sum to zero", async () => {
    const id = await post(PAID);
    expect(await linesOf(id)).toEqual(PAID);
  });

  it("refuses an entry whose lines don't sum to zero, when it commits", async () => {
    await expect(
      post(
        [
          ["RAZORPAY_BALANCE", 129_400],
          ["VENUE_SALES", -132_000],
        ],
        { source_key: "test:unbalanced" },
      ),
    ).rejects.toMatchObject({ code: "YK010" });
    expect(await entryCount("test:unbalanced")).toBe(0);
  });

  it("refuses an entry with fewer than two lines", async () => {
    await expect(post([])).rejects.toMatchObject({ code: "YK010" });
    await expect(post([["RAZORPAY_BALANCE", 100]])).rejects.toMatchObject({ code: "YK010" });
  });

  it("refuses zero lines and two lines for one account", async () => {
    await expect(
      post([
        ["RAZORPAY_BALANCE", 0],
        ["VENUE_SALES", 0],
      ]),
    ).rejects.toThrow(/ledger_line_amount_nonzero/);
    await expect(
      post([
        ["RAZORPAY_BALANCE", 100],
        ["RAZORPAY_BALANCE", -100],
      ]),
    ).rejects.toThrow(/ledger_line_one_per_account/);
  });

  it("never changes or removes a posted entry or line", async () => {
    const id = await post(PAID);
    await expect(
      t.db
        .updateTable("ledger_entry")
        .set({ occurred_at: new Date() })
        .where("id", "=", id)
        .execute(),
    ).rejects.toMatchObject({ code: "YK012" });
    await expect(
      sql`UPDATE ledger_line SET amount_paise = 1 WHERE entry_id = ${id}`.execute(t.db),
    ).rejects.toMatchObject({ code: "YK012" });
    await expect(
      t.db.deleteFrom("ledger_line").where("entry_id", "=", id).execute(),
    ).rejects.toMatchObject({ code: "YK012" });
    await expect(
      t.db.deleteFrom("ledger_entry").where("id", "=", id).execute(),
    ).rejects.toMatchObject({ code: "YK012" });
    await expect(sql`TRUNCATE ledger_line`.execute(t.db)).rejects.toMatchObject({
      code: "YK012",
    });
    await expect(sql`TRUNCATE ledger_entry CASCADE`.execute(t.db)).rejects.toMatchObject({
      code: "YK012",
    });
    expect(await linesOf(id)).toEqual(PAID);
  });

  it("seals an entry when its transaction commits", async () => {
    const id = await post(PAID);
    await expect(
      t.db.transaction().execute((trx) =>
        trx
          .insertInto("ledger_line")
          .values([
            { entry_id: id, account: "DISCOUNTS", amount_paise: 10_000 },
            { entry_id: id, account: "COLLECTED_AT_VENUE", amount_paise: -10_000 },
          ])
          .execute(),
      ),
    ).rejects.toMatchObject({ code: "YK012" });
    expect(await linesOf(id)).toEqual(PAID);
  });

  it("posts each source once", async () => {
    await post(PAID, { source_key: "payment:pay_Once123" });
    await expect(post(PAID, { source_key: "payment:pay_Once123" })).rejects.toThrow(
      /ledger_entry_source_key_unique/,
    );
    expect(await entryCount("payment:pay_Once123")).toBe(1);
  });

  it("needs a source key like kind:id", async () => {
    await expect(post(PAID, { source_key: "Payment 42" })).rejects.toThrow(
      /ledger_entry_source_key_format/,
    );
    await expect(post(PAID, { source_key: "payment:" })).rejects.toThrow(
      /ledger_entry_source_key_format/,
    );
  });

  it("links a reversal to the entry it reverses, once", async () => {
    const id = await post(PAID);
    const back = PAID.map(([account, amount]): Line => [account, -amount]);
    await expect(post(back, { kind: "REVERSAL" })).rejects.toThrow(/ledger_entry_reversal_target/);
    await expect(post(PAID, { reverses_entry_id: id })).rejects.toThrow(
      /ledger_entry_reversal_target/,
    );
    await post(back, { kind: "REVERSAL", reverses_entry_id: id });
    await expect(post(back, { kind: "REVERSAL", reverses_entry_id: id })).rejects.toThrow(
      /ledger_entry_reverses_once/,
    );
  });

  it("keeps every venue's books at zero", async () => {
    const { rows } = await sql<{ total: string }>`
      SELECT coalesce(sum(l.amount_paise), 0)::text AS total
      FROM ledger_line l
        JOIN ledger_entry e ON e.id = l.entry_id
      WHERE e.venue_id = ${venueId}
    `.execute(t.db);
    expect(rows[0]!.total).toBe("0");
  });
});
