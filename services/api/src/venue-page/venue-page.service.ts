import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { VenuePage, VenuePageCourt } from "@yoorker/contracts";
import type { Db } from "@yoorker/db";
import { sql } from "kysely";
import { DB } from "../database/database.module";
import { DisabledPhotoStorage, PHOTO_STORAGE, type PhotoStorage } from "../photos/photo-storage";
import { toDays } from "../schedule/schedule-rules";

@Injectable()
export class VenuePageService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(PHOTO_STORAGE) private readonly storage: PhotoStorage,
  ) {}

  async bySlug(slug: string): Promise<VenuePage> {
    const venue = await this.db
      .selectFrom("venue")
      .innerJoin("city", "city.id", "venue.city_id")
      .select([
        "venue.id",
        "venue.slug",
        "venue.name",
        "venue.address",
        "venue.locality",
        "venue.timezone",
        "venue.amenities",
        "venue.rules",
        "city.slug as citySlug",
        "city.name as cityName",
        "city.state as cityState",
        sql<number>`ST_Y(venue.location::geometry)`.as("lat"),
        sql<number>`ST_X(venue.location::geometry)`.as("lng"),
      ])
      .where("venue.slug", "=", slug.toLowerCase())
      .where("venue.is_active", "=", true)
      .where("venue.deleted_at", "is", null)
      .executeTakeFirst();
    if (!venue) throw new NotFoundException("Venue not found");

    const [courts, photos] = await Promise.all([this.courts(venue.id), this.photos(venue.id)]);
    const { citySlug, cityName, cityState, lat, lng, ...rest } = venue;
    return {
      ...rest,
      city: { slug: citySlug, name: cityName, state: cityState },
      location: { lat, lng },
      photos,
      courts,
    };
  }

  private async courts(venueId: string): Promise<VenuePageCourt[]> {
    const courts = await this.db
      .selectFrom("court")
      .select([
        "id",
        "name",
        "sports",
        "surface",
        "capacity",
        "start_step_minutes as startStepMinutes",
        "base_price_per_hour_paise as basePrice",
      ])
      .where("venue_id", "=", venueId)
      .where("is_active", "=", true)
      .orderBy("created_at")
      .execute();
    if (courts.length === 0) return [];
    const ids = courts.map((c) => c.id);
    const [durations, windows, hourly] = await Promise.all([
      this.db
        .selectFrom("court_duration")
        .select(["court_id", "minutes", "label", "sport", "price_paise as pricePaise"])
        .where("court_id", "in", ids)
        .orderBy("position")
        .execute(),
      this.db
        .selectFrom("opening_hours")
        .select([
          "court_id",
          "weekday",
          "opens_minute as opensMinute",
          "closes_minute as closesMinute",
        ])
        .where("court_id", "in", ids)
        .execute(),
      this.db
        .selectFrom("price_rule")
        .select(["court_id", sql<number>`min(price_paise)::int`.as("lowest")])
        .where("court_id", "in", ids)
        .where("unit", "=", "PER_HOUR")
        .groupBy("court_id")
        .execute(),
    ]);
    return courts.map(({ basePrice, ...court }) => {
      const prices = [basePrice, hourly.find((h) => h.court_id === court.id)?.lowest].filter(
        (p): p is number => p !== null && p !== undefined,
      );
      return {
        ...court,
        durations: durations
          .filter((d) => d.court_id === court.id)
          .map(({ minutes, label, sport, pricePaise }) => ({ minutes, label, sport, pricePaise })),
        days: toDays(windows.filter((w) => w.court_id === court.id)),
        fromPricePerHourPaise: prices.length > 0 ? Math.min(...prices) : null,
      };
    });
  }

  private async photos(venueId: string): Promise<string[]> {
    if (this.storage instanceof DisabledPhotoStorage) return [];
    const rows = await this.db
      .selectFrom("venue_photo")
      .select("object_key")
      .where("venue_id", "=", venueId)
      .orderBy("position")
      .execute();
    return rows.map((row) => this.storage.publicUrl(row.object_key));
  }
}
