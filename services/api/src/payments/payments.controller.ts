import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import {
  verifyPaymentSchema,
  type Booking,
  type Checkout,
  type VerifyPayment,
} from "@yoorker/contracts";
import { CurrentActor, type Actor } from "../common/actor";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { PaymentsService } from "./payments.service";

const id = new ParseUUIDPipe();

@Controller("bookings/:bookingId/checkout")
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post()
  @HttpCode(200)
  checkout(
    @CurrentActor() actor: Actor,
    @Param("bookingId", id) bookingId: string,
  ): Promise<Checkout> {
    return this.payments.checkout(actor, bookingId);
  }

  @Post("verify")
  @HttpCode(200)
  verify(
    @CurrentActor() actor: Actor,
    @Param("bookingId", id) bookingId: string,
    @Body(new ZodValidationPipe(verifyPaymentSchema)) body: VerifyPayment,
  ): Promise<Booking> {
    return this.payments.verify(actor, bookingId, body);
  }
}
