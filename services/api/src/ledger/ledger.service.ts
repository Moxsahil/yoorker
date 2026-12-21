import { Inject, Injectable } from "@nestjs/common";
import type { Database, Db, LedgerKind } from "@yoorker/db";
import { sql, type Kysely } from "kysely";
import { isUniqueViolation } from "../common/pg-errors";
import { DB } from "../database/database.module";
import {
  assertBalanced,
  emptyBalances,
  LedgerError,
  reversalOf,
  type AccountBalances,
  type LedgerLine,
} from "./postings";

export interface LedgerPosting {
  kind: Exclude<LedgerKind, "REVERSAL">;
  /** One per business event, like payment:pay_N3x2 or refund:<id>. Posting it again is a no-op. */
  sourceKey: string;
  venueId: string;
  bookingId?: string | null;
  /** The payment row this entry records, for PAYMENT entries. */
  paymentId?: string | null;
  occurredAt: Date;
  lines: readonly LedgerLine[];
}

export interface PostedEntry {
  id: string;
  /** False when this source key was already posted with the same lines. */
  created: boolean;
}

export class LedgerConflictError extends LedgerError {}

interface EntryToInsert extends Omit<LedgerPosting, "kind"> {
  kind: LedgerKind;
  reversesEntryId: string | null;
}

function toPaise(value: string): number {
  const n = Number(value);
  if (!Number.isSafeInteger(n)) throw new LedgerError(`${value} paise is too large to handle`);
  return n;
}

function sameLines(
  stored: { account: string; amount_paise: string }[],
  given: readonly LedgerLine[],
) {
  if (stored.length !== given.length) return false;
  const byAccount = new Map(stored.map((l) => [l.account, toPaise(l.amount_paise)]));
  return given.every((l) => byAccount.get(l.account) === l.amountPaise);
}

@Injectable()
export class LedgerService {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Writes inside the caller's transaction, so the entry commits with the change it records. */
  async post(trx: Kysely<Database>, posting: LedgerPosting): Promise<PostedEntry> {
    assertBalanced(posting.lines);
    return this.insert(trx, { ...posting, reversesEntryId: null });
  }

  async reverse(
    trx: Kysely<Database>,
    entryId: string,
    reversal: { sourceKey: string; occurredAt: Date },
  ): Promise<PostedEntry> {
    const original = await trx
      .selectFrom("ledger_entry")
      .select(["kind", "venue_id", "booking_id", "payment_id"])
      .where("id", "=", entryId)
      .executeTakeFirst();
    if (!original) throw new LedgerError(`Ledger entry ${entryId} doesn't exist`);
    if (original.kind === "REVERSAL") {
      throw new LedgerError(`Ledger entry ${entryId} is a reversal; post a new entry instead`);
    }
    const stored = await trx
      .selectFrom("ledger_line")
      .select(["account", "amount_paise"])
      .where("entry_id", "=", entryId)
      .execute();
    const lines = reversalOf(
      stored.map((l) => ({ account: l.account, amountPaise: toPaise(l.amount_paise) })),
    );
    try {
      return await this.insert(trx, {
        kind: "REVERSAL",
        sourceKey: reversal.sourceKey,
        venueId: original.venue_id,
        bookingId: original.booking_id,
        paymentId: original.payment_id,
        occurredAt: reversal.occurredAt,
        lines,
        reversesEntryId: entryId,
      });
    } catch (error) {
      if (isUniqueViolation(error, "ledger_entry_reverses_once")) {
        throw new LedgerConflictError(`Ledger entry ${entryId} is already reversed`);
      }
      throw error;
    }
  }

  /** Debit-positive totals per account, over entries that occurred in [from, to). */
  async balances(
    venueId: string,
    period: { from?: Date; to?: Date } = {},
    db: Kysely<Database> = this.db,
  ): Promise<AccountBalances> {
    let query = db
      .selectFrom("ledger_line")
      .innerJoin("ledger_entry", "ledger_entry.id", "ledger_line.entry_id")
      .select(["ledger_line.account", sql<string>`sum(ledger_line.amount_paise)::text`.as("total")])
      .where("ledger_entry.venue_id", "=", venueId)
      .groupBy("ledger_line.account");
    if (period.from) query = query.where("ledger_entry.occurred_at", ">=", period.from);
    if (period.to) query = query.where("ledger_entry.occurred_at", "<", period.to);
    const totals = emptyBalances();
    for (const row of await query.execute()) totals[row.account] = toPaise(row.total);
    return totals;
  }

  private async insert(trx: Kysely<Database>, entry: EntryToInsert): Promise<PostedEntry> {
    // ON CONFLICT waits for a concurrent post of the same key to commit, and under READ COMMITTED
    // the lookup below then sees it, so a retried or duplicated event never writes twice.
    const inserted = await trx
      .insertInto("ledger_entry")
      .values({
        kind: entry.kind,
        source_key: entry.sourceKey,
        venue_id: entry.venueId,
        booking_id: entry.bookingId ?? null,
        payment_id: entry.paymentId ?? null,
        reverses_entry_id: entry.reversesEntryId,
        occurred_at: entry.occurredAt,
      })
      .onConflict((oc) => oc.column("source_key").doNothing())
      .returning("id")
      .executeTakeFirst();
    if (!inserted) return { id: await this.matchExisting(trx, entry), created: false };

    await trx
      .insertInto("ledger_line")
      .values(
        entry.lines.map((line) => ({
          entry_id: inserted.id,
          account: line.account,
          amount_paise: line.amountPaise,
        })),
      )
      .execute();
    return { id: inserted.id, created: true };
  }

  private async matchExisting(trx: Kysely<Database>, entry: EntryToInsert): Promise<string> {
    const existing = await trx
      .selectFrom("ledger_entry")
      .select(["id", "kind", "venue_id", "booking_id", "payment_id", "reverses_entry_id"])
      .where("source_key", "=", entry.sourceKey)
      .executeTakeFirstOrThrow();
    const stored = await trx
      .selectFrom("ledger_line")
      .select(["account", "amount_paise"])
      .where("entry_id", "=", existing.id)
      .execute();
    const same =
      existing.kind === entry.kind &&
      existing.venue_id === entry.venueId &&
      existing.booking_id === (entry.bookingId ?? null) &&
      existing.payment_id === (entry.paymentId ?? null) &&
      existing.reverses_entry_id === entry.reversesEntryId &&
      sameLines(stored, entry.lines);
    if (!same) {
      throw new LedgerConflictError(
        `${entry.sourceKey} is already posted with different details; use a new source key`,
      );
    }
    return existing.id;
  }
}
