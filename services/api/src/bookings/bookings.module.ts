import { Module } from "@nestjs/common";
import { AuditService } from "../audit/audit.service";
import { AuthModule } from "../auth/auth.module";
import { CLOCK, systemClock } from "../common/clock";
import { PhotosModule } from "../photos/photos.module";
import { SlotsModule } from "../slots/slots.module";
import { BookingsController } from "./bookings.controller";
import { BookingsService } from "./bookings.service";
import { DeskController } from "./desk.controller";
import { DeskService } from "./desk.service";
import { HoldExpiry } from "./hold-expiry";
import { OverviewService } from "./overview.service";

@Module({
  imports: [AuthModule, PhotosModule, SlotsModule],
  controllers: [BookingsController, DeskController],
  providers: [
    AuditService,
    BookingsService,
    DeskService,
    HoldExpiry,
    OverviewService,
    { provide: CLOCK, useValue: systemClock },
  ],
  exports: [BookingsService],
})
export class BookingsModule {}
