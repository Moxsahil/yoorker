import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Res } from "@nestjs/common";
import {
  bookingCalendarQuerySchema,
  bookingListQuerySchema,
  createDeskBookingSchema,
  customerLookupQuerySchema,
  deskSlotsQuerySchema,
  type BookingCalendar,
  type BookingCalendarQuery,
  type BookingList,
  type BookingListQuery,
  type CustomerLookup,
  type DeskBooking,
  type DeskBookingInput,
  type DeskSlots,
  type DeskSlotsQuery,
} from "@yoorker/contracts";
import type { Response } from "express";
import { CurrentActor, type Actor } from "../common/actor";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { DeskService } from "./desk.service";

const id = new ParseUUIDPipe();

@Controller("venues/:venueId")
export class DeskController {
  constructor(private readonly desk: DeskService) {}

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
}
