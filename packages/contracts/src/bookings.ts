import { z } from "zod";
import { blockReasonSchema, localDateTimeSchema } from "./blocks";
import { bookingMinutesSchema, PRICE_SOURCES, rupeesInPaiseSchema } from "./pricing";
import { clockTimeSchema } from "./schedule";
import { slotSchema } from "./slots";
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

export const PAYMENT_MODES = ["CASH", "UPI", "CARD"] as const;
export const paymentModeSchema = z.enum(PAYMENT_MODES);
export type PaymentMode = z.infer<typeof paymentModeSchema>;

export const HOLD_MINUTES = 5;

export const createBookingSchema = z.object({
  date: z.iso.date(),
  startsAt: z.iso.datetime(),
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
  /** What the player pays, after any discount. */
  pricePaise: z.int(),
  discountPaise: z.int(),
  paymentMode: paymentModeSchema.nullable(),
  priceSource: priceSourceSchema,
  priceRuleName: z.string().nullable(),
  createdAt: z.iso.datetime(),
  statusChangedAt: z.iso.datetime(),
  checkedInAt: z.iso.datetime().nullable(),
  checkedInBy: z.string().nullable(),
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

const idempotencyKeySchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{8,100}$/, "Send 8 to 100 letters, digits, - or _ as the key");

/** A 10-digit Indian mobile number, typed any way ("098111 00042", "+91 98111-00042"), as E.164. */
export const indianMobileSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"))
  .transform((digits) => `+91${digits}`);

export const DESK_SOURCES = ["WALK_IN", "PHONE"] as const;

export const createDeskBookingSchema = z
  .object({
    courtId: z.uuid(),
    date: z.iso.date(),
    startsAt: z.iso.datetime(),
    minutes: bookingMinutesSchema,
    sport: sportSchema.optional(),
    source: z.enum(DESK_SOURCES).default("WALK_IN"),
    playerName: z.string().trim().min(1, "Enter the player's name").max(100),
    playerPhone: indianMobileSchema.nullable().default(null),
    discountPaise: rupeesInPaiseSchema.default(0),
    paid: z.boolean(),
    paymentMode: paymentModeSchema.nullable().default(null),
    idempotencyKey: idempotencyKeySchema,
  })
  .refine((b) => !b.paid || b.paymentMode !== null, {
    message: "Pick how they paid",
    path: ["paymentMode"],
  });
export type CreateDeskBooking = z.input<typeof createDeskBookingSchema>;
export type DeskBookingInput = z.output<typeof createDeskBookingSchema>;

export const deskSlotsQuerySchema = z.object({
  courtId: z.uuid(),
  date: z.iso.date(),
  minutes: z.coerce.number().pipe(bookingMinutesSchema),
  sport: sportSchema.optional(),
});
export type DeskSlotsQuery = z.infer<typeof deskSlotsQuerySchema>;

export const deskSlotSchema = slotSchema.extend({
  /** Already under way, but the desk can still book the rest of it for a walk-in. */
  started: z.boolean(),
});
export type DeskSlot = z.infer<typeof deskSlotSchema>;

export const deskSlotsSchema = z.object({
  courtId: z.uuid(),
  date: z.iso.date(),
  minutes: z.int(),
  timezone: z.string(),
  slots: z.array(deskSlotSchema),
});
export type DeskSlots = z.infer<typeof deskSlotsSchema>;

export const customerLookupQuerySchema = z.object({ phone: indianMobileSchema });

export const customerLookupSchema = z.object({
  phone: z.string(),
  /** The name from the player's latest booking at this organisation, if any. */
  name: z.string().nullable(),
  bookings: z.int(),
  lastPlayedOn: z.iso.date().nullable(),
});
export type CustomerLookup = z.infer<typeof customerLookupSchema>;

export const CHECK_IN_EARLY_MINUTES = 60;

export const checkInSchema = z.object({
  paymentMode: paymentModeSchema.nullable().default(null),
});
export type CheckIn = z.input<typeof checkInSchema>;
export type CheckInInput = z.output<typeof checkInSchema>;

export const arrivalsSchema = z.object({
  venueId: z.uuid(),
  timezone: z.string(),
  date: z.iso.date(),
  bookings: z.array(deskBookingSchema),
});
export type Arrivals = z.infer<typeof arrivalsSchema>;

export const LIVE_STATES = ["IN_PLAY", "BEING_BOOKED", "FREE", "UNAVAILABLE"] as const;
export const liveStateSchema = z.enum(LIVE_STATES);
export type LiveState = z.infer<typeof liveStateSchema>;

export const UNAVAILABLE_REASONS = ["BLOCKED", "CLOSED", "TURNED_OFF"] as const;
export const unavailableReasonSchema = z.enum(UNAVAILABLE_REASONS);
export type UnavailableReason = z.infer<typeof unavailableReasonSchema>;

export const LIVE_SEGMENT_KINDS = ["FREE", "BOOKED", "HELD", "BLOCKED"] as const;
export const liveSegmentSchema = z.object({
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  kind: z.enum(LIVE_SEGMENT_KINDS),
});
export type LiveSegment = z.infer<typeof liveSegmentSchema>;

export const liveCourtSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  sports: z.array(sportSchema),
  isActive: z.boolean(),
  state: liveStateSchema,
  until: z.iso.datetime().nullable(),
  unavailable: unavailableReasonSchema.nullable(),
  block: z.object({ reason: blockReasonSchema, note: z.string().nullable() }).nullable(),
  booking: deskBookingSchema.nullable(),
  nextFreeAt: z.iso.datetime().nullable(),
  upNext: z.array(deskBookingSchema),
  day: z.array(liveSegmentSchema),
});
export type LiveCourt = z.infer<typeof liveCourtSchema>;

export const liveBoardSchema = z.object({
  venueId: z.uuid(),
  timezone: z.string(),
  date: z.iso.date(),
  now: z.iso.datetime(),
  courts: z.array(liveCourtSchema),
});
export type LiveBoard = z.infer<typeof liveBoardSchema>;

export const MY_BOOKING_VIEWS = ["upcoming", "past"] as const;
export type MyBookingView = (typeof MY_BOOKING_VIEWS)[number];

export const myBookingsQuerySchema = z.object({
  when: z.enum(MY_BOOKING_VIEWS).default("upcoming"),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type MyBookingsQuery = z.infer<typeof myBookingsQuerySchema>;

export const myBookingSchema = bookingSchema.extend({
  courtName: z.string(),
  venue: z.object({
    slug: z.string(),
    name: z.string(),
    locality: z.string().nullable(),
    city: z.string(),
    photo: z.url().nullable(),
  }),
});
export type MyBooking = z.infer<typeof myBookingSchema>;

export const myBookingsSchema = z.object({
  items: z.array(myBookingSchema),
  nextCursor: z.string().nullable(),
});
export type MyBookings = z.infer<typeof myBookingsSchema>;
