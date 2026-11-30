import { Module } from "@nestjs/common";
import { PhotosModule } from "../photos/photos.module";
import { VenuePageController } from "./venue-page.controller";
import { VenuePageService } from "./venue-page.service";

@Module({
  imports: [PhotosModule],
  controllers: [VenuePageController],
  providers: [VenuePageService],
})
export class VenuePageModule {}
