import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
} from "@nestjs/common";
import {
  checkInSchema,
  bookingCalendarQuerySchema,
  bookingListQuerySchema,
  createDeskBookingSchema,
  customerLookupQuerySchema,
  deskSlotsQuerySchema,
  overviewQuerySchema,
  type Arrivals,
  type BookingCalendar,
  type BookingCalendarQuery,
  type BookingList,
  type BookingListQuery,
  type CheckInInput,
  type CustomerLookup,
  type DeskBooking,
  type DeskBookingInput,
  type DeskSlots,
  type DeskSlotsQuery,
  type LiveBoard,
  type OverviewQuery,
  type VenueOverview,
} from "@yoorker/contracts";
import type { Response } from "express";
import { CurrentActor, type Actor } from "../common/actor";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { DeskService } from "./desk.service";
import { OverviewService } from "./overview.service";

const id = new ParseUUIDPipe();

@Controller("venues/:venueId")
export class DeskController {
  constructor(
    private readonly desk: DeskService,
    private readonly overviews: OverviewService,
  ) {}

  @Get("overview")
  overview(
    @CurrentActor() actor: Actor,
    @Param("venueId", id) venueId: string,
    @Query(new ZodValidationPipe(overviewQuerySchema)) query: OverviewQuery,
  ): Promise<VenueOverview> {
    return this.overviews.overview(actor, venueId, query);
  }

  @Get("bookings/calendar")
  calendar(
    @CurrentActor() actor: Actor,
    @Param("venueId", id) venueId: string,
    @Query(new ZodValidationPipe(bookingCalendarQuerySchema)) query: BookingCalendarQuery,
  ): Promise<BookingCalendar> {
    return this.desk.calendar(actor, venueId, query);
  }

  @Get("bookings/slots")
  slots(
    @CurrentActor() actor: Actor,
    @Param("venueId", id) venueId: string,
    @Query(new ZodValidationPipe(deskSlotsQuerySchema)) query: DeskSlotsQuery,
  ): Promise<DeskSlots> {
    return this.desk.freeSlots(actor, venueId, query);
  }

  @Get("bookings")
  list(
    @CurrentActor() actor: Actor,
    @Param("venueId", id) venueId: string,
    @Query(new ZodValidationPipe(bookingListQuerySchema)) query: BookingListQuery,
  ): Promise<BookingList> {
    return this.desk.list(actor, venueId, query);
  }

  @Post("bookings")
  async create(
    @CurrentActor() actor: Actor,
    @Param("venueId", id) venueId: string,
    @Body(new ZodValidationPipe(createDeskBookingSchema)) body: DeskBookingInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<DeskBooking> {
    const { booking, created } = await this.desk.create(actor, venueId, body);
    res.status(created ? 201 : 200);
    return booking;
  }

  @Get("customers/lookup")
  lookup(
    @CurrentActor() actor: Actor,
    @Param("venueId", id) venueId: string,
    @Query(new ZodValidationPipe(customerLookupQuerySchema)) query: { phone: string },
  ): Promise<CustomerLookup> {
    return this.desk.lookup(actor, venueId, query.phone);
  }

  @Get("arrivals")
  arrivals(@CurrentActor() actor: Actor, @Param("venueId", id) venueId: string): Promise<Arrivals> {
    return this.desk.arrivals(actor, venueId);
  }

  @Get("live")
  live(@CurrentActor() actor: Actor, @Param("venueId", id) venueId: string): Promise<LiveBoard> {
    return this.desk.live(actor, venueId);
  }

  @Post("bookings/:bookingId/check-in")
  @HttpCode(200)
  checkIn(
    @CurrentActor() actor: Actor,
    @Param("venueId", id) venueId: string,
    @Param("bookingId", id) bookingId: string,
    @Body(new ZodValidationPipe(checkInSchema)) body: CheckInInput,
  ): Promise<DeskBooking> {
    return this.desk.checkIn(actor, venueId, bookingId, body);
  }

  @Delete("bookings/:bookingId/check-in")
  undoCheckIn(
    @CurrentActor() actor: Actor,
    @Param("venueId", id) venueId: string,
    @Param("bookingId", id) bookingId: string,
  ): Promise<DeskBooking> {
    return this.desk.undoCheckIn(actor, venueId, bookingId);
  }

  @Post("bookings/:bookingId/complete")
  @HttpCode(200)
  complete(
    @CurrentActor() actor: Actor,
    @Param("venueId", id) venueId: string,
    @Param("bookingId", id) bookingId: string,
  ): Promise<DeskBooking> {
    return this.desk.complete(actor, venueId, bookingId);
  }

  @Post("bookings/:bookingId/no-show")
  @HttpCode(200)
  noShow(
    @CurrentActor() actor: Actor,
    @Param("venueId", id) venueId: string,
    @Param("bookingId", id) bookingId: string,
  ): Promise<DeskBooking> {
    return this.desk.noShow(actor, venueId, bookingId);
  }
}
