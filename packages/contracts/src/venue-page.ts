import { z } from "zod";
import { courtDurationSchema, dayScheduleSchema } from "./schedule";
import { citySchema, courtSurfaceSchema, locationSchema, sportSchema } from "./venues";

export const venuePageCourtSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  sports: z.array(sportSchema),
  surface: courtSurfaceSchema,
  capacity: z.int(),
  startStepMinutes: z.int(),
  /** Empty until the owner sets this court's hours; such a court can't be booked yet. */
  durations: z.array(courtDurationSchema),
  days: z.array(dayScheduleSchema).default([]),
  /** The lowest hourly price of the court's base price and hourly rules. */
  fromPricePerHourPaise: z.int().nullable(),
});
export type VenuePageCourt = z.infer<typeof venuePageCourtSchema>;

export const venuePageSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  address: z.string(),
  locality: z.string().nullable(),
  city: citySchema,
  location: locationSchema,
  timezone: z.string(),
  amenities: z.array(z.string()),
  rules: z.array(z.string()),
  photos: z.array(z.url()),
  courts: z.array(venuePageCourtSchema),
});
export type VenuePage = z.infer<typeof venuePageSchema>;
