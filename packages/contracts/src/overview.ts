import { z } from "zod";
import { deskBookingSchema } from "./bookings";

export const MAX_OVERVIEW_DAYS = 92;

const daysIn = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;

export const overviewQuerySchema = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine((q) => q.from <= q.to, {
    message: "The end date is before the start date",
    path: ["to"],
  })
  .refine((q) => daysIn(q.from, q.to) <= MAX_OVERVIEW_DAYS, {
    message: `Pick up to ${MAX_OVERVIEW_DAYS} days`,
    path: ["to"],
  });
export type OverviewQuery = z.infer<typeof overviewQuerySchema>;

export const overviewMoneySchema = z.object({
  collectedPaise: z.int(),
  toCollectPaise: z.int(),
  refundedPaise: z.int(),
});
export type OverviewMoney = z.infer<typeof overviewMoneySchema>;

export const overviewCourtSchema = z.object({
  courtId: z.uuid(),
  bookings: z.int(),
  bookedMinutes: z.int(),
  collectedPaise: z.int().nullable(),
});
export type OverviewCourt = z.infer<typeof overviewCourtSchema>;

export const overviewPeriodSchema = z.object({
  from: z.iso.date(),
  to: z.iso.date(),
  days: z.int(),
  bookings: z.int(),
  cancelled: z.int(),
  noShows: z.int(),
  atDesk: z.int(),
  bookedMinutes: z.int(),
  customers: z.int(),
  newCustomers: z.int(),
  money: overviewMoneySchema.nullable(),
  courts: z.array(overviewCourtSchema),
});
export type OverviewPeriod = z.infer<typeof overviewPeriodSchema>;

const overviewPointSchema = z.object({
  bookings: z.int(),
  collectedPaise: z.int().nullable(),
});

export const ACTIVITY_KINDS = ["BOOKED", "CHECKED_IN", "NO_SHOW", "CANCELLED"] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export const overviewActivitySchema = z.object({
  kind: z.enum(ACTIVITY_KINDS),
  at: z.iso.datetime(),
  booking: deskBookingSchema,
});
export type OverviewActivity = z.infer<typeof overviewActivitySchema>;

export const venueOverviewSchema = z.object({
  venueId: z.uuid(),
  timezone: z.string(),
  now: z.iso.datetime(),
  current: overviewPeriodSchema.extend({
    byDay: z.array(overviewPointSchema.extend({ date: z.iso.date() })),
    byHour: z.array(overviewPointSchema.extend({ hour: z.int().min(0).max(23) })),
  }),
  previous: overviewPeriodSchema,
  today: z.object({
    date: z.iso.date(),
    bookings: z.int(),
    checkedIn: z.int(),
    toCome: z.int(),
    unpaid: z.array(deskBookingSchema),
  }),
  upcoming: z.object({
    nextSevenDays: z.int(),
    notPaid: z.int(),
    next: z.array(deskBookingSchema),
  }),
  activity: z.array(overviewActivitySchema),
});
export type VenueOverview = z.infer<typeof venueOverviewSchema>;
