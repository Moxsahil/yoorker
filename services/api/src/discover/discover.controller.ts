import { Controller, Get, Query } from "@nestjs/common";
import {
  discoverVenuesQuerySchema,
  type DiscoverVenues,
  type DiscoverVenuesQuery,
} from "@yoorker/contracts";
import { Public } from "../auth/public.decorator";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { DiscoverService } from "./discover.service";

@Controller("discover")
export class DiscoverController {
  constructor(private readonly discover: DiscoverService) {}

  @Public()
  @Get("venues")
  venues(
    @Query(new ZodValidationPipe(discoverVenuesQuerySchema)) query: DiscoverVenuesQuery,
  ): Promise<DiscoverVenues> {
    return this.discover.venues(query);
  }
}
