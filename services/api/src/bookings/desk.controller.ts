import { Controller, Get, Param, ParseUUIDPipe, Query } from "@nestjs/common";
import {
  bookingCalendarQuerySchema,
  bookingListQuerySchema,
  type BookingCalendar,
  type BookingCalendarQuery,
  type BookingList,
  type BookingListQuery,
} from "@yoorker/contracts";
import { CurrentActor, type Actor } from "../common/actor";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { DeskService } from "./desk.service";

const id = new ParseUUIDPipe();

@Controller("venues/:venueId/bookings")
export class DeskController {
  constructor(private readonly desk: DeskService) {}

  @Get("calendar")
  calendar(
    @CurrentActor() actor: Actor,
    @Param("venueId", id) venueId: string,
    @Query(new ZodValidationPipe(bookingCalendarQuerySchema)) query: BookingCalendarQuery,
  ): Promise<BookingCalendar> {
    return this.desk.calendar(actor, venueId, query);
  }

  @Get()
  list(
    @CurrentActor() actor: Actor,
    @Param("venueId", id) venueId: string,
    @Query(new ZodValidationPipe(bookingListQuerySchema)) query: BookingListQuery,
  ): Promise<BookingList> {
    return this.desk.list(actor, venueId, query);
  }
}
