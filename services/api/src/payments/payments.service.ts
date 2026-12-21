import {
  BadRequestException,
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { HOLD_MINUTES, type Booking, type Checkout, type VerifyPayment } from "@yoorker/contracts";
import type { Database, Db, PaymentOutcome, PaymentState } from "@yoorker/db";
import type { Kysely } from "kysely";
import { bookingReference, BookingsService } from "../bookings/bookings.service";
import type { Actor } from "../common/actor";
import { CLOCK, type Clock } from "../common/clock";
import { DB } from "../database/database.module";
import { LedgerService } from "../ledger/ledger.service";
import { bookingPaidOnline, paymentToReturn } from "../ledger/postings";
import {
  PAYMENTS_OFF,
  RAZORPAY,
  RazorpayError,
  type RazorpayGateway,
  type RazorpayPayment,
} from "./razorpay";

const NOT_A_HOLD = "This booking isn't waiting for payment";
const HOLD_RAN_OUT = "Your 5 minutes ran out. Pick the time again.";
const NOT_VERIFIED = "We couldn't verify that payment";

/** A Razorpay payment that doesn't match the order we made: a bug, or someone tampering. */
export class PaymentMismatchError extends Error {
  override name = "PaymentMismatchError";
}

interface Settled {
  outcome: PaymentOutcome | null;
  /** The booking's reference, when this call decided the outcome. */
  decidedFor: string | null;
}

interface OrderRow {
  id: string;
  booking_id: string;
  purpose: "BOOKING" | "SHARE";
  razorpay_order_id: string;
  amount_paise: number;
}

/** Razorpay's status, as far as money goes. "created" means nothing happened yet. */
function stateOf(payment: RazorpayPayment): PaymentState | null {
  if (payment.captured) return "CAPTURED";
  if (payment.status === "authorized") return "AUTHORIZED";
  if (payment.status === "failed" || payment.status === "refunded") return "FAILED";
  return null;
}

function movesForward(from: PaymentState, to: PaymentState): boolean {
  return from === "FAILED" ? to !== "FAILED" : from === "AUTHORIZED" && to === "CAPTURED";
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(RAZORPAY) private readonly razorpay: RazorpayGateway,
    private readonly ledger: LedgerService,
    private readonly bookings: BookingsService,
  ) {}

  async checkout(actor: Actor, bookingId: string): Promise<Checkout> {
    const gateway = this.gateway();
    const booking = await this.playersBooking(actor, bookingId);
    const now = this.clock.now();
    if (booking.status !== "HELD") throw new ConflictException(NOT_A_HOLD);
    if (booking.hold_expires_at! <= now) throw new ConflictException(HOLD_RAN_OUT);

    const existing = await this.bookingOrder(this.db, bookingId);
    if (existing) return this.toCheckout(actor, booking, existing, booking.hold_expires_at!);
    if (booking.price_paise === 0) throw new ConflictException("This booking has nothing to pay");

    let created;
    try {
      created = await gateway.createOrder({
        amountPaise: booking.price_paise,
        receipt: bookingReference(booking.number),
        notes: { bookingId },
      });
    } catch (error) {
      throw this.unavailable(error, "Couldn't start the payment. Try again.");
    }

    // Two Pay taps can race here; the unique order per booking lets one win, and the other
    // answers with the winner's order. Its own Razorpay order is never shown, so never paid.
    const saved = await this.db.transaction().execute(async (trx) => {
      const order = await trx
        .insertInto("payment_order")
        .values({
          booking_id: bookingId,
          purpose: "BOOKING",
          account: gateway.account,
          razorpay_order_id: created.id,
          amount_paise: created.amountPaise,
        })
        .onConflict((oc) => oc.column("booking_id").where("purpose", "=", "BOOKING").doNothing())
        .returning(["id", "booking_id", "purpose", "razorpay_order_id", "amount_paise"])
        .executeTakeFirst();
      if (!order) return null;
      const extended = await trx
        .updateTable("booking")
        .set({ hold_expires_at: new Date(now.getTime() + HOLD_MINUTES * 60_000) })
        .where("id", "=", bookingId)
        .where("status", "=", "HELD")
        .where("hold_expires_at", ">", now)
        .returning("hold_expires_at")
        .executeTakeFirst();
      if (!extended) throw new ConflictException(HOLD_RAN_OUT);
      return { order, holdExpiresAt: extended.hold_expires_at! };
    });
    if (saved) {
      this.logger.log(`Started payment ${created.id} for ${bookingReference(booking.number)}`);
      return this.toCheckout(actor, booking, saved.order, saved.holdExpiresAt);
    }
    return this.checkout(actor, bookingId);
  }

  async verify(actor: Actor, bookingId: string, result: VerifyPayment): Promise<Booking> {
    const gateway = this.gateway();
    const booking = await this.playersBooking(actor, bookingId);
    const order = await this.bookingOrder(this.db, bookingId);
    if (!order) throw new ConflictException("This booking has no payment to check");

    const reference = bookingReference(booking.number);
    if (
      result.razorpayOrderId !== order.razorpay_order_id ||
      !gateway.checkoutSignatureValid(
        order.razorpay_order_id,
        result.razorpayPaymentId,
        result.razorpaySignature,
      )
    ) {
      this.logger.warn(`Refused a checkout result for ${reference}: ${result.razorpayPaymentId}`);
      throw new BadRequestException(NOT_VERIFIED);
    }

    let payment: RazorpayPayment;
    try {
      payment = await gateway.fetchPayment(result.razorpayPaymentId);
    } catch (error) {
      throw this.unavailable(error, "Couldn't confirm the payment yet. Your booking updates soon.");
    }
    if (payment.order_id !== order.razorpay_order_id) {
      throw new PaymentMismatchError(
        `Payment ${payment.id} is for order ${payment.order_id}, not ${order.razorpay_order_id}`,
      );
    }
    await this.settle(payment, this.clock.now());
    return this.bookings.get(actor, bookingId);
  }

  /**
   * Records what Razorpay says about a payment and, the first time it is captured, decides what
   * the money does: confirm the hold, or owe it back. The checkout result and the checkout sweep
   * end here, and so will the webhook; the order's row lock lets only one of them decide.
   */
  async settle(payment: RazorpayPayment, seenAt: Date): Promise<PaymentOutcome | null> {
    const state = stateOf(payment);
    if (!state || !payment.order_id) return null;
    const orderId = payment.order_id;

    const settled = await this.db.transaction().execute(async (trx): Promise<Settled> => {
      const order = await trx
        .selectFrom("payment_order")
        .select(["id", "booking_id", "purpose", "razorpay_order_id", "amount_paise"])
        .where("razorpay_order_id", "=", orderId)
        .forUpdate()
        .executeTakeFirst();
      if (!order) throw new PaymentMismatchError(`Payment ${payment.id} is for unknown ${orderId}`);
      if (order.purpose !== "BOOKING") {
        throw new PaymentMismatchError(`Payment ${payment.id} is for a ${order.purpose} order`);
      }
      if (payment.amount !== order.amount_paise || payment.currency !== "INR") {
        throw new PaymentMismatchError(
          `Payment ${payment.id} is ${payment.amount} ${payment.currency}; ` +
            `order ${orderId} is ${order.amount_paise} INR`,
        );
      }

      const row = await this.record(trx, order, payment, state, seenAt);
      if (row.state !== "CAPTURED" || row.outcome) {
        return { outcome: row.outcome, decidedFor: null };
      }

      const booking = await trx
        .selectFrom("booking")
        .innerJoin("court", "court.id", "booking.court_id")
        .select([
          "booking.id",
          "booking.number",
          "booking.status",
          "booking.payment_status",
          "court.venue_id",
        ])
        .where("booking.id", "=", order.booking_id)
        .forUpdate("booking")
        .executeTakeFirstOrThrow();

      let outcome: PaymentOutcome;
      if (booking.status === "HELD") {
        await trx
          .updateTable("booking")
          .set({ status: "CONFIRMED", payment_status: "PAID" })
          .where("id", "=", booking.id)
          .execute();
        outcome = "CONFIRMED_BOOKING";
      } else {
        outcome = booking.payment_status === "PAID" ? "DUPLICATE" : "LATE";
      }

      const money = { amountPaise: row.amount_paise, feePaise: row.fee_paise ?? 0 };
      await this.ledger.post(trx, {
        kind: "PAYMENT",
        sourceKey: `payment:${payment.id}`,
        venueId: booking.venue_id,
        bookingId: booking.id,
        paymentId: row.id,
        occurredAt: row.captured_at!,
        lines: outcome === "CONFIRMED_BOOKING" ? bookingPaidOnline(money) : paymentToReturn(money),
      });
      await trx.updateTable("payment").set({ outcome }).where("id", "=", row.id).execute();
      return { outcome, decidedFor: bookingReference(booking.number) };
    });

    if (settled.decidedFor) {
      const what = `Payment ${payment.id} for ${settled.decidedFor}`;
      if (settled.outcome === "CONFIRMED_BOOKING") this.logger.log(`${what} confirmed it`);
      else this.logger.warn(`${what} is ${settled.outcome}; it is owed back to the player`);
    }
    return settled.outcome;
  }

  private async record(
    trx: Kysely<Database>,
    order: OrderRow,
    payment: RazorpayPayment,
    state: PaymentState,
    seenAt: Date,
  ) {
    const columns = ["id", "state", "outcome", "amount_paise", "fee_paise", "captured_at"] as const;
    const values = {
      state,
      method: payment.method ?? null,
      fee_paise: payment.fee ?? null,
      tax_paise: payment.tax ?? null,
      captured_at: state === "CAPTURED" ? seenAt : null,
    };
    const stored = await trx
      .selectFrom("payment")
      .select(columns)
      .where("razorpay_payment_id", "=", payment.id)
      .executeTakeFirst();
    if (!stored) {
      return trx
        .insertInto("payment")
        .values({
          payment_order_id: order.id,
          razorpay_payment_id: payment.id,
          amount_paise: payment.amount,
          ...values,
        })
        .returning(columns)
        .executeTakeFirstOrThrow();
    }
    if (!movesForward(stored.state, state)) return stored;
    return trx
      .updateTable("payment")
      .set(values)
      .where("id", "=", stored.id)
      .returning(columns)
      .executeTakeFirstOrThrow();
  }

  private gateway(): RazorpayGateway {
    if (!this.razorpay.enabled) throw new ServiceUnavailableException(PAYMENTS_OFF);
    return this.razorpay;
  }

  /** Razorpay being down is the player's 503; wrong keys or a bug stays a reported 500. */
  private unavailable(error: unknown, message: string): unknown {
    if (error instanceof HttpException) return error;
    if (error instanceof RazorpayError && error.failure === "unavailable") {
      this.logger.warn(error.message);
      return new ServiceUnavailableException(message);
    }
    return error;
  }

  private async playersBooking(actor: Actor, bookingId: string) {
    const booking = await this.db
      .selectFrom("booking")
      .select(["id", "number", "status", "hold_expires_at", "price_paise", "player_id"])
      .where("id", "=", bookingId)
      .executeTakeFirst();
    if (!booking || booking.player_id !== actor.userId) {
      throw new NotFoundException("Booking not found");
    }
    return booking;
  }

  private bookingOrder(db: Kysely<Database>, bookingId: string): Promise<OrderRow | undefined> {
    return db
      .selectFrom("payment_order")
      .select(["id", "booking_id", "purpose", "razorpay_order_id", "amount_paise"])
      .where("booking_id", "=", bookingId)
      .where("purpose", "=", "BOOKING")
      .executeTakeFirst();
  }

  private async toCheckout(
    actor: Actor,
    booking: { number: string },
    order: OrderRow,
    holdExpiresAt: Date,
  ): Promise<Checkout> {
    const player = await this.db
      .selectFrom("app_user")
      .select(["name", "email", "phone"])
      .where("id", "=", actor.userId)
      .executeTakeFirstOrThrow();
    return {
      keyId: this.razorpay.keyId,
      testMode: this.razorpay.testMode,
      orderId: order.razorpay_order_id,
      amountPaise: order.amount_paise,
      currency: "INR",
      reference: bookingReference(booking.number),
      holdExpiresAt: holdExpiresAt.toISOString(),
      prefill: { name: player.name, email: player.email, contact: player.phone },
    };
  }
}
