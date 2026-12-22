import { z } from "zod";
import { citySchema, locationSchema, sportSchema } from "./venues";

export const DISCOVER_RADII_KM = [5, 10, 25] as const;
export const MAX_DISCOVER_RADIUS_KM = 50;

const coordinate = (name: string, limit: number) =>
  z
    .string()
    .trim()
    .max(32)
    .regex(/^-?\d{1,3}(\.\d+)?$/, `Send the ${name} as a number`)
    .transform(Number)
    .pipe(z.number().min(-limit).max(limit));

export const discoverVenuesQuerySchema = z.object({
  lat: coordinate("latitude", 90),
  lng: coordinate("longitude", 180),
  sport: sportSchema.optional(),
  radiusKm: z.coerce.number().int().min(1).max(MAX_DISCOVER_RADIUS_KM).optional(),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type DiscoverVenuesQuery = z.infer<typeof discoverVenuesQuerySchema>;

export const discoverVenueSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  locality: z.string().nullable(),
  city: citySchema,
  location: locationSchema,
  distanceMeters: z.int(),
  sports: z.array(sportSchema),
  courts: z.int(),
  fromPricePerHourPaise: z.int().nullable(),
  photo: z.url().nullable(),
});
export type DiscoverVenue = z.infer<typeof discoverVenueSchema>;

export const discoverVenuesSchema = z.object({
  area: z.object({ radiusKm: z.int(), expanded: z.boolean() }),
  venues: z.array(discoverVenueSchema),
  nextCursor: z.string().nullable(),
});
export type DiscoverVenues = z.infer<typeof discoverVenuesSchema>;
