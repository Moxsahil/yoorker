import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { entriesFor, ledgerEvent } from "../testing/ledger-events";
import {
  assertBalanced,
  bookingPaidOnline,
  cancellationRefunded,
  commissionCharged,
  deskPaid,
  LedgerError,
  paymentReturned,
  paymentToReturn,
  reversalOf,
  trialBalance,
  type LedgerLine,
} from "./postings";

const total = (lines: readonly LedgerLine[]) => lines.reduce((sum, l) => sum + l.amountPaise, 0);

describe("posting rules", () => {
  it("books a ₹1,320 UPI payment with a ₹26 fee as the venue's sale, less the fee", () => {
    expect(bookingPaidOnline({ amountPaise: 132_000, feePaise: 2_600 })).toEqual([
      { account: "RAZORPAY_BALANCE", amountPaise: 129_400 },
      { account: "GATEWAY_FEES", amountPaise: 2_600 },
      { account: "VENUE_SALES", amountPaise: -132_000 },
    ]);
  });

  it("leaves out lines of zero", () => {
    expect(bookingPaidOnline({ amountPaise: 50_000, feePaise: 0 })).toEqual([
      { account: "RAZORPAY_BALANCE", amountPaise: 50_000 },
      { account: "VENUE_SALES", amountPaise: -50_000 },
    ]);
    expect(deskPaid({ pricePaise: 0, discountPaise: 80_000 })).toEqual([
      { account: "DISCOUNTS", amountPaise: 80_000 },
      { account: "VENUE_SALES", amountPaise: -80_000 },
    ]);
  });

  it("owes a late payment back to the player, and clears it when the refund lands", () => {
    const received = paymentToReturn({ amountPaise: 132_000, feePaise: 2_600 });
    const returned = paymentReturned({ amountPaise: 132_000 });
    const books = trialBalance([received, returned]);
    expect(books.PAYMENTS_TO_RETURN).toBe(0);
    expect(books.VENUE_SALES).toBe(0);
    expect(books.RAZORPAY_BALANCE).toBe(-2_600);
    expect(books.GATEWAY_FEES).toBe(2_600);
  });

  it("records a desk payment at list price, with the discount on its own line", () => {
    expect(deskPaid({ pricePaise: 100_000, discountPaise: 20_000 })).toEqual([
      { account: "COLLECTED_AT_VENUE", amountPaise: 100_000 },
      { account: "DISCOUNTS", amountPaise: 20_000 },
      { account: "VENUE_SALES", amountPaise: -120_000 },
    ]);
  });

  it("keeps commission on its own pair of accounts", () => {
    expect(commissionCharged({ amountPaise: 2_000 })).toEqual([
      { account: "COMMISSION_CHARGED", amountPaise: 2_000 },
      { account: "PLATFORM_COMMISSION", amountPaise: -2_000 },
    ]);
  });

  it("refuses amounts that aren't whole positive paise, and fees above the amount", () => {
    expect(() => bookingPaidOnline({ amountPaise: 0, feePaise: 0 })).toThrow(LedgerError);
    expect(() => bookingPaidOnline({ amountPaise: 1_320.5, feePaise: 0 })).toThrow(LedgerError);
    expect(() => bookingPaidOnline({ amountPaise: 132_000, feePaise: -1 })).toThrow(LedgerError);
    expect(() => bookingPaidOnline({ amountPaise: 100, feePaise: 101 })).toThrow(/more than/);
    expect(() => cancellationRefunded({ amountPaise: -500 })).toThrow(LedgerError);
    expect(() => deskPaid({ pricePaise: 0, discountPaise: 0 })).toThrow(LedgerError);
  });

  it("reverses an entry line for line", () => {
    const paid = bookingPaidOnline({ amountPaise: 132_000, feePaise: 2_600 });
    const back = reversalOf(paid);
    expect(back).toEqual([
      { account: "RAZORPAY_BALANCE", amountPaise: -129_400 },
      { account: "GATEWAY_FEES", amountPaise: -2_600 },
      { account: "VENUE_SALES", amountPaise: 132_000 },
    ]);
    expect(Object.values(trialBalance([paid, back])).every((v) => v === 0)).toBe(true);
  });

  it("refuses entries that can't be posted", () => {
    expect(() => assertBalanced([{ account: "RAZORPAY_BALANCE", amountPaise: 100 }])).toThrow(
      /two or more/,
    );
    expect(() =>
      assertBalanced([
        { account: "RAZORPAY_BALANCE", amountPaise: 100 },
        { account: "VENUE_SALES", amountPaise: -90 },
      ]),
    ).toThrow(/sum to 10/);
    expect(() =>
      assertBalanced([
        { account: "RAZORPAY_BALANCE", amountPaise: 100 },
        { account: "RAZORPAY_BALANCE", amountPaise: -100 },
      ]),
    ).toThrow(/twice/);
    expect(() =>
      assertBalanced([
        { account: "RAZORPAY_BALANCE", amountPaise: 0 },
        { account: "VENUE_SALES", amountPaise: 0 },
      ]),
    ).toThrow(/non-zero/);
    expect(() =>
      assertBalanced([
        { account: "RAZORPAY_BALANCE", amountPaise: 2 ** 53 },
        { account: "VENUE_SALES", amountPaise: -(2 ** 53) },
      ]),
    ).toThrow(/non-zero whole number/);
  });
});

describe("the books", () => {
  it("balance to the paisa for any mix of payments, refunds and desk sales", () => {
    fc.assert(
      fc.property(fc.array(ledgerEvent, { maxLength: 60 }), (events) => {
        const entries = events.flatMap(entriesFor);
        for (const entry of entries) {
          assertBalanced(entry);
          expect(total(entry)).toBe(0);
        }
        const books = trialBalance(entries);
        expect(Object.values(books).reduce((a, b) => a + b, 0)).toBe(0);

        const owedBack = events
          .filter((e) => e.type === "late" && !e.refunded)
          .reduce((sum, e) => sum + (e.type === "late" ? e.amount : 0), 0);
        expect(books.PAYMENTS_TO_RETURN + owedBack).toBe(0);

        const held = books.RAZORPAY_BALANCE + books.COLLECTED_AT_VENUE;
        const earningsNet =
          -books.VENUE_SALES - books.VENUE_REFUNDS - books.DISCOUNTS - books.GATEWAY_FEES;
        expect(held - (earningsNet - books.PAYMENTS_TO_RETURN)).toBe(0);
      }),
    );
  });
});
