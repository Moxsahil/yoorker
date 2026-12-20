import fc from "fast-check";
import {
  bookingPaidOnline,
  cancellationRefunded,
  deskPaid,
  paymentReturned,
  paymentToReturn,
  type LedgerLine,
} from "../ledger/postings";

export type LedgerEvent =
  | { type: "paid"; amount: number; fee: number }
  | { type: "late"; amount: number; fee: number; refunded: boolean }
  | { type: "cancelled"; amount: number; fee: number; refundShare: number }
  | { type: "desk"; price: number; discount: number };

const rupees = (min: number, max: number) => fc.integer({ min, max }).map((r) => r * 100);
const feeOf = (amount: number) => fc.integer({ min: 0, max: Math.floor(amount * 0.03) });

export const ledgerEvent: fc.Arbitrary<LedgerEvent> = fc.oneof(
  rupees(1, 20_000).chain((amount) =>
    feeOf(amount).map((fee): LedgerEvent => ({ type: "paid", amount, fee })),
  ),
  rupees(1, 20_000).chain((amount) =>
    fc
      .tuple(feeOf(amount), fc.boolean())
      .map(([fee, refunded]): LedgerEvent => ({ type: "late", amount, fee, refunded })),
  ),
  rupees(1, 20_000).chain((amount) =>
    fc
      .tuple(feeOf(amount), fc.double({ min: 0.01, max: 1, noNaN: true }))
      .map(([fee, refundShare]): LedgerEvent => ({ type: "cancelled", amount, fee, refundShare })),
  ),
  fc
    .tuple(rupees(0, 20_000), rupees(0, 2_000))
    .filter(([price, discount]) => price + discount > 0)
    .map(([price, discount]): LedgerEvent => ({ type: "desk", price, discount })),
);

export function entriesFor(e: LedgerEvent): LedgerLine[][] {
  switch (e.type) {
    case "paid":
      return [bookingPaidOnline({ amountPaise: e.amount, feePaise: e.fee })];
    case "late": {
      const received = paymentToReturn({ amountPaise: e.amount, feePaise: e.fee });
      return e.refunded ? [received, paymentReturned({ amountPaise: e.amount })] : [received];
    }
    case "cancelled": {
      const refund = Math.max(100, Math.round((e.amount * e.refundShare) / 100) * 100);
      return [
        bookingPaidOnline({ amountPaise: e.amount, feePaise: e.fee }),
        cancellationRefunded({ amountPaise: Math.min(refund, e.amount) }),
      ];
    }
    case "desk":
      return [deskPaid({ pricePaise: e.price, discountPaise: e.discount })];
  }
}
