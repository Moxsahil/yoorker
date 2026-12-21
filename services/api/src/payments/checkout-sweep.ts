import { Inject, Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common";
import type { Db } from "@yoorker/db";
import type { PgBoss } from "pg-boss";
import { CLOCK, type Clock } from "../common/clock";
import { DB } from "../database/database.module";
import { JOBS } from "../jobs/jobs.module";
import { PaymentsService } from "./payments.service";
import { RAZORPAY, RazorpayError, type RazorpayGateway, type RazorpayPayment } from "./razorpay";

export const SWEEP_CHECKOUTS = "checkout.sweep";

/** How long after its hold a booking waits for an approved payment, or for Razorpay to answer. */
export const PAYMENT_GRACE_MINUTES = 10;

const BATCH = 50;

export interface CheckoutSweepResult {
  confirmed: number;
  expired: number;
  waiting: number;
}

@Injectable()
export class CheckoutSweep implements OnApplicationBootstrap {
  private readonly logger = new Logger(CheckoutSweep.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(JOBS) private readonly boss: PgBoss,
    @Inject(RAZORPAY) private readonly razorpay: RazorpayGateway,
    private readonly payments: PaymentsService,
  ) {}

  async onApplicationBootstrap() {
    await this.boss.createQueue(SWEEP_CHECKOUTS);
    await this.boss.schedule(SWEEP_CHECKOUTS, "* * * * *");
    await this.boss.work(SWEEP_CHECKOUTS, async () => {
      await this.sweep();
    });
  }

  /** Holds that ran out while being paid for: asks Razorpay before letting each one go. */
  async sweep(): Promise<CheckoutSweepResult> {
    const now = this.clock.now();
    const due = await this.db
      .selectFrom("booking")
      .innerJoin("payment_order", "payment_order.booking_id", "booking.id")
      .select(["booking.id", "booking.hold_expires_at", "payment_order.razorpay_order_id"])
      .where("payment_order.purpose", "=", "BOOKING")
      .where("booking.status", "=", "HELD")
      .where("booking.hold_expires_at", "<=", now)
      .orderBy("booking.hold_expires_at")
      .limit(BATCH)
      .execute();

    const result: CheckoutSweepResult = { confirmed: 0, expired: 0, waiting: 0 };
    for (const hold of due) {
      const graceOver =
        hold.hold_expires_at!.getTime() + PAYMENT_GRACE_MINUTES * 60_000 <= now.getTime();
      const outcome = await this.release(hold.id, hold.razorpay_order_id, graceOver, now);
      if (outcome) result[outcome] += 1;
    }
    if (result.confirmed + result.expired > 0) {
      this.logger.log(
        `Checkout sweep: ${result.confirmed} confirmed, ${result.expired} expired, ` +
          `${result.waiting} still waiting`,
      );
    }
    return result;
  }

  private async release(
    bookingId: string,
    orderId: string,
    graceOver: boolean,
    now: Date,
  ): Promise<keyof CheckoutSweepResult | null> {
    let payments: RazorpayPayment[] = [];
    try {
      payments = await this.razorpay.orderPayments(orderId);
      for (const payment of payments) await this.payments.settle(payment, now);
    } catch (error) {
      this.complain(orderId, error);
      if (!graceOver) return "waiting";
    }

    const booking = await this.db
      .selectFrom("booking")
      .select("status")
      .where("id", "=", bookingId)
      .executeTakeFirstOrThrow();
    if (booking.status === "CONFIRMED") return "confirmed";
    if (booking.status !== "HELD") return null;
    if (!graceOver && payments.some((p) => p.status === "authorized" && !p.captured)) {
      return "waiting";
    }

    const expired = await this.db
      .updateTable("booking")
      .set({ status: "EXPIRED" })
      .where("id", "=", bookingId)
      .where("status", "=", "HELD")
      .returning("id")
      .executeTakeFirst();
    return expired ? "expired" : null;
  }

  private complain(orderId: string, error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    if (error instanceof RazorpayError && error.failure === "unavailable") {
      this.logger.warn(`Couldn't ask Razorpay about ${orderId}: ${message}`);
    } else {
      this.logger.error(`Couldn't settle ${orderId}: ${message}`);
    }
  }
}
