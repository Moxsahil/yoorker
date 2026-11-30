import { Controller, Get, Param } from "@nestjs/common";
import type { VenuePage } from "@yoorker/contracts";
import { Public } from "../auth/public.decorator";
import { VenuePageService } from "./venue-page.service";

@Controller("public/venues")
export class VenuePageController {
  constructor(private readonly venuePage: VenuePageService) {}

  @Public()
  @Get(":slug")
  get(@Param("slug") slug: string): Promise<VenuePage> {
    return this.venuePage.bySlug(slug);
  }
}
