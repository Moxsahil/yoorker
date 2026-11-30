import { z } from "zod";
import { blockReasonSchema, localDateTimeSchema } from "./blocks";
import { bookingMinutesSchema, PRICE_SOURCES } from "./pricing";
import { clockTimeSchema } from "./schedule";
import { sportSchema } from "./venues";

export const bookingStatusSchema = z.enum([
  "HELD",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
  "EXPIRED",
]);
export type BookingStatus = z.infer<typeof bookingStatusSchema>;

export const paymentStatusSchema = z.enum(["NOT_PAID", "PAID", "REFUNDED"]);
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;

export const bookingSourceSchema = z.enum(["ONLINE", "WALK_IN", "PHONE"]);
export type BookingSource = z.infer<typeof bookingSourceSchema>;

export const priceSourceSchema = z.enum(PRICE_SOURCES);
export type PriceSource = z.infer<typeof priceSourceSchema>;

export const HOLD_MINUTES = 5;

export const createBookingSchema = z.object({
  date: z.iso.date(),
  start: clockTimeSchema,
  minutes: bookingMinutesSchema,
  sport: sportSchema.optional(),
  idempotencyKey: z
    .string()
    .regex(/^[A-Za-z0-9_-]{8,100}$/, "Send 8 to 100 letters, digits, - or _ as the key"),
});
export type CreateBooking = z.infer<typeof createBookingSchema>;

export const bookingSchema = z.object({
  id: z.uuid(),
  reference: z.string(),
  courtId: z.uuid(),
  venueId: z.uuid(),
  date: z.iso.date(),
  start: clockTimeSchema,
  end: clockTimeSchema,
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  minutes: z.int(),
  sport: sportSchema,
  status: bookingStatusSchema,
  paymentStatus: paymentStatusSchema,
  source: bookingSourceSchema,
  holdExpiresAt: z.iso.datetime().nullable(),
  pricePaise: z.int(),
  priceSource: priceSourceSchema,
  priceRuleName: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type Booking = z.infer<typeof bookingSchema>;

/** A booking as the owner's desk sees it: the player and the court name included. */
export const deskBookingSchema = z.object({
  id: z.uuid(),
  reference: z.string(),
  courtId: z.uuid(),
  courtName: z.string(),
  date: z.iso.date(),
  start: clockTimeSchema,
  end: clockTimeSchema,
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  minutes: z.int(),
  sport: sportSchema,
  status: bookingStatusSchema,
  paymentStatus: paymentStatusSchema,
  source: bookingSourceSchema,
  holdExpiresAt: z.iso.datetime().nullable(),
  player: z.object({
    name: z.string().nullable(),
    /** Full E.164 for owners and managers; masked, like "+91 98••• ••042", for staff. */
    phone: z.string().nullable(),
    phoneMasked: z.boolean(),
  }),
  pricePaise: z.int(),
  priceSource: priceSourceSchema,
  priceRuleName: z.string().nullable(),
  createdAt: z.iso.datetime(),
  statusChangedAt: z.iso.datetime(),
});
export type DeskBooking = z.infer<typeof deskBookingSchema>;

export const deskBlockSchema = z.object({
  id: z.uuid(),
  courtId: z.uuid(),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  from: localDateTimeSchema,
  to: localDateTimeSchema,
  reason: blockReasonSchema,
  note: z.string().nullable(),
});
export type DeskBlock = z.infer<typeof deskBlockSchema>;

export const MAX_CALENDAR_DAYS = 7;

export const bookingCalendarQuerySchema = z.object({
  from: z.iso.date(),
  days: z.coerce.number().int().min(1).max(MAX_CALENDAR_DAYS).default(1),
});
export type BookingCalendarQuery = z.infer<typeof bookingCalendarQuerySchema>;

export const bookingCalendarSchema = z.object({
  venueId: z.uuid(),
  timezone: z.string(),
  from: z.iso.date(),
  days: z.int(),
  courts: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      sports: z.array(sportSchema),
      isActive: z.boolean(),
    }),
  ),
  bookings: z.array(deskBookingSchema),
  blocks: z.array(deskBlockSchema),
});
export type BookingCalendar = z.infer<typeof bookingCalendarSchema>;

export const BOOKING_LIST_VIEWS = ["today", "upcoming", "past"] as const;
export type BookingListView = (typeof BOOKING_LIST_VIEWS)[number];

export const bookingListQuerySchema = z.object({
  when: z.enum(BOOKING_LIST_VIEWS).default("today"),
  /** A player name, phone number or booking reference such as BK-00042. */
  q: z.string().trim().max(60).optional(),
  courtId: z.uuid().optional(),
  status: bookingStatusSchema.exclude(["EXPIRED"]).optional(),
  payment: paymentStatusSchema.optional(),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(40),
});
export type BookingListQuery = z.infer<typeof bookingListQuerySchema>;

export const bookingListSchema = z.object({
  items: z.array(deskBookingSchema),
  nextCursor: z.string().nullable(),
});
export type BookingList = z.infer<typeof bookingListSchema>;
