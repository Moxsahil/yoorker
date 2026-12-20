import { LEDGER_ACCOUNTS, type LedgerAccount } from "@yoorker/db";

/** Positive amounts are debits (where the money is), negative amounts are credits (whose it is). */
export interface LedgerLine {
  account: LedgerAccount;
  amountPaise: number;
}

export type AccountBalances = Record<LedgerAccount, number>;

export class LedgerError extends Error {}

function paise(name: string, value: number, allowZero = false): number {
  if (!Number.isSafeInteger(value) || value < 0 || (value === 0 && !allowZero)) {
    throw new LedgerError(
      `${name} must be a whole number of paise${allowZero ? "" : " above zero"}, not ${value}`,
    );
  }
  return value;
}

function lines(...pairs: [LedgerAccount, number][]): LedgerLine[] {
  return pairs
    .filter(([, amountPaise]) => amountPaise !== 0)
    .map(([account, amountPaise]) => ({ account, amountPaise }));
}

function received(name: string, amountPaise: number, feePaise: number) {
  const amount = paise(`${name} amountPaise`, amountPaise);
  const fee = paise(`${name} feePaise`, feePaise, true);
  if (fee > amount) {
    throw new LedgerError(`${name} fee (${fee}) can't be more than the amount (${amount})`);
  }
  return { amount, fee };
}

export function bookingPaidOnline(p: { amountPaise: number; feePaise: number }): LedgerLine[] {
  const { amount, fee } = received("Booking payment", p.amountPaise, p.feePaise);
  return lines(["RAZORPAY_BALANCE", amount - fee], ["GATEWAY_FEES", fee], ["VENUE_SALES", -amount]);
}

/** Late, duplicate and share payments: received, but owed back to the player. */
export function paymentToReturn(p: { amountPaise: number; feePaise: number }): LedgerLine[] {
  const { amount, fee } = received("Payment to return", p.amountPaise, p.feePaise);
  return lines(
    ["RAZORPAY_BALANCE", amount - fee],
    ["GATEWAY_FEES", fee],
    ["PAYMENTS_TO_RETURN", -amount],
  );
}

export function paymentReturned(p: { amountPaise: number }): LedgerLine[] {
  const amount = paise("Returned amountPaise", p.amountPaise);
  return lines(["PAYMENTS_TO_RETURN", amount], ["RAZORPAY_BALANCE", -amount]);
}

export function cancellationRefunded(p: { amountPaise: number }): LedgerLine[] {
  const amount = paise("Refund amountPaise", p.amountPaise);
  return lines(["VENUE_REFUNDS", amount], ["RAZORPAY_BALANCE", -amount]);
}

/** Cash, UPI or card taken at the desk. pricePaise is what the player paid after the discount. */
export function deskPaid(p: { pricePaise: number; discountPaise: number }): LedgerLine[] {
  const price = paise("Desk pricePaise", p.pricePaise, true);
  const discount = paise("Desk discountPaise", p.discountPaise, true);
  if (price + discount === 0) throw new LedgerError("A desk payment needs a price or a discount");
  return lines(
    ["COLLECTED_AT_VENUE", price],
    ["DISCOUNTS", discount],
    ["VENUE_SALES", -(price + discount)],
  );
}

export function commissionCharged(p: { amountPaise: number }): LedgerLine[] {
  const amount = paise("Commission amountPaise", p.amountPaise);
  return lines(["COMMISSION_CHARGED", amount], ["PLATFORM_COMMISSION", -amount]);
}

export function reversalOf(original: readonly LedgerLine[]): LedgerLine[] {
  return original.map(({ account, amountPaise }) => ({ account, amountPaise: -amountPaise }));
}

export function assertBalanced(entryLines: readonly LedgerLine[]): void {
  if (entryLines.length < 2) {
    throw new LedgerError(`A ledger entry needs two or more lines, not ${entryLines.length}`);
  }
  const seen = new Set<LedgerAccount>();
  let total = 0;
  for (const { account, amountPaise } of entryLines) {
    if (!LEDGER_ACCOUNTS.includes(account)) throw new LedgerError(`Unknown account ${account}`);
    if (seen.has(account)) throw new LedgerError(`${account} appears twice in one entry`);
    if (!Number.isSafeInteger(amountPaise) || amountPaise === 0) {
      throw new LedgerError(
        `${account} needs a non-zero whole number of paise, not ${amountPaise}`,
      );
    }
    seen.add(account);
    total += amountPaise;
  }
  if (total !== 0) throw new LedgerError(`The entry's lines sum to ${total} paise, not zero`);
}

export function emptyBalances(): AccountBalances {
  return Object.fromEntries(LEDGER_ACCOUNTS.map((a) => [a, 0])) as AccountBalances;
}

export function trialBalance(entries: readonly (readonly LedgerLine[])[]): AccountBalances {
  const totals = emptyBalances();
  for (const entry of entries) {
    for (const { account, amountPaise } of entry) totals[account] += amountPaise;
  }
  return totals;
}
