import { Module } from "@nestjs/common";
import { PhotosModule } from "../photos/photos.module";
import { DiscoverController } from "./discover.controller";
import { DiscoverService } from "./discover.service";

@Module({
  imports: [PhotosModule],
  controllers: [DiscoverController],
  providers: [DiscoverService],
})
export class DiscoverModule {}
