import { Module } from "@nestjs/common";
import { BookingsModule } from "../bookings/bookings.module";
import { CLOCK, systemClock } from "../common/clock";
import { ENV, type Env } from "../config/env";
import { LedgerModule } from "../ledger/ledger.module";
import { CheckoutSweep } from "./checkout-sweep";
import { PaymentsController } from "./payments.controller";
import { PaymentsService } from "./payments.service";
import { DisabledRazorpay, HttpRazorpay, RAZORPAY } from "./razorpay";

@Module({
  imports: [BookingsModule, LedgerModule],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    CheckoutSweep,
    { provide: CLOCK, useValue: systemClock },
    {
      provide: RAZORPAY,
      inject: [ENV],
      useFactory: (env: Env) =>
        env.RAZORPAY ? new HttpRazorpay(env.RAZORPAY) : new DisabledRazorpay(),
    },
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
