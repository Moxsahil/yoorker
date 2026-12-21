import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { BlocksModule } from "./blocks/blocks.module";
import { BookingsModule } from "./bookings/bookings.module";
import { LoggerModule } from "./common/logger.module";
import { ConfigModule } from "./config/config.module";
import { DatabaseModule } from "./database/database.module";
import { DiscoverModule } from "./discover/discover.module";
import { EventsModule } from "./events/events.module";
import { HealthController } from "./health/health.controller";
import { JobsModule } from "./jobs/jobs.module";
import { LedgerModule } from "./ledger/ledger.module";
import { MembersModule } from "./members/members.module";
import { ObservabilityModule } from "./observability/observability.module";
import { PaymentsModule } from "./payments/payments.module";
import { PhotosModule } from "./photos/photos.module";
import { PricingModule } from "./pricing/pricing.module";
import { ScheduleModule } from "./schedule/schedule.module";
import { SlotsModule } from "./slots/slots.module";
import { VenuePageModule } from "./venue-page/venue-page.module";
import { VenuesModule } from "./venues/venues.module";

@Module({
  imports: [
    ConfigModule,
    LoggerModule,
    ObservabilityModule,
    DatabaseModule,
    JobsModule,
    AuthModule,
    VenuesModule,
    MembersModule,
    PhotosModule,
    ScheduleModule,
    PricingModule,
    BlocksModule,
    SlotsModule,
    BookingsModule,
    EventsModule,
    LedgerModule,
    PaymentsModule,
    VenuePageModule,
    DiscoverModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
