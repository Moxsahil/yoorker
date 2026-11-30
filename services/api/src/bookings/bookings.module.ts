import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CLOCK, systemClock } from "../common/clock";
import { SlotsModule } from "../slots/slots.module";
import { BookingsController } from "./bookings.controller";
import { BookingsService } from "./bookings.service";
import { DeskController } from "./desk.controller";
import { DeskService } from "./desk.service";
import { HoldExpiry } from "./hold-expiry";

@Module({
  imports: [AuthModule, SlotsModule],
  controllers: [BookingsController, DeskController],
  providers: [BookingsService, DeskService, HoldExpiry, { provide: CLOCK, useValue: systemClock }],
})
export class BookingsModule {}
