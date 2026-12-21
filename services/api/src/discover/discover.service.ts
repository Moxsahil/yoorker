import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import {
  DISCOVER_RADII_KM,
  MAX_DISCOVER_RADIUS_KM,
  sportSchema,
  type DiscoverVenues,
  type DiscoverVenuesQuery,
} from "@yoorker/contracts";
import { point, type Db } from "@yoorker/db";
import { sql } from "kysely";
import { DB } from "../database/database.module";
import { coverPhotoKey, coverPhotoUrl } from "../photos/cover-photo";
import { PHOTO_STORAGE, type PhotoStorage } from "../photos/photo-storage";

interface Row {
  id: string;
  slug: string;
  name: string;
  locality: string | null;
  citySlug: string;
  cityName: string;
  cityState: string;
  lat: number;
  lng: number;
  meters: number;
  courts: number;
  sports: string[];
  price: number | null;
  photoKey: string | null;
}

interface After {
  radiusKm: number;
  meters: number;
  id: string;
}

const LARGEST = Math.max(...DISCOVER_RADII_KM);

const encodeCursor = (radiusKm: number, row: Row) =>
  Buffer.from(`${radiusKm}|${row.meters}|${row.id}`).toString("base64url");

function decodeCursor(cursor: string): After {
  const [radius, meters, id] = Buffer.from(cursor, "base64url").toString().split("|");
  const radiusKm = Number(radius);
  if (
    !Number.isInteger(radiusKm) ||
    radiusKm < 1 ||
    radiusKm > MAX_DISCOVER_RADIUS_KM ||
    !/^\d{1,8}$/.test(meters ?? "") ||
    !/^[0-9a-f-]{36}$/.test(id ?? "")
  ) {
    throw new BadRequestException("That page link has expired. Search again.");
  }
  return { radiusKm, meters: Number(meters), id: id! };
}

@Injectable()
export class DiscoverService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(PHOTO_STORAGE) private readonly storage: PhotoStorage,
  ) {}

  async venues(query: DiscoverVenuesQuery): Promise<DiscoverVenues> {
    const after = query.cursor ? decodeCursor(query.cursor) : null;
    const radiusKm = after?.radiusKm ?? query.radiusKm ?? (await this.widen(query));
    if (radiusKm === null) {
      return { area: { radiusKm: LARGEST, expanded: true }, venues: [], nextCursor: null };
    }
    const rows = await this.nearest(query, radiusKm, after);
    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    return {
      area: { radiusKm, expanded: query.radiusKm === undefined && radiusKm > DISCOVER_RADII_KM[0] },
      venues: page.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        locality: row.locality,
        city: { slug: row.citySlug, name: row.cityName, state: row.cityState },
        location: { lat: row.lat, lng: row.lng },
        distanceMeters: row.meters,
        sports: sportSchema.options.filter((sport) => row.sports.includes(sport)),
        courts: row.courts,
        fromPricePerHourPaise: row.price,
        photo: coverPhotoUrl(this.storage, row.photoKey),
      })),
      nextCursor: rows.length > query.limit && last ? encodeCursor(radiusKm, last) : null,
    };
  }

  private async widen(query: DiscoverVenuesQuery): Promise<number | null> {
    const [nearest] = await this.nearest(query, LARGEST, null, 1);
    if (!nearest) return null;
    // Strictly inside, because meters is rounded and ST_DWithin compares the exact distance.
    return DISCOVER_RADII_KM.find((km) => nearest.meters < km * 1000) ?? LARGEST;
  }

  private async nearest(
    query: DiscoverVenuesQuery,
    radiusKm: number,
    after: After | null,
    limit = query.limit + 1,
  ): Promise<Row[]> {
    const here = point(query.lng, query.lat);
    const distance = sql<number>`round(ST_Distance(venue.location, ${here}))::int`;
    const playable = sql`court.venue_id = venue.id and court.is_active and exists (select 1 from opening_hours where opening_hours.court_id = court.id)${
      query.sport ? sql` and court.sports @> array[${query.sport}]::text[]` : sql``
    }`;
    const { rows } = await sql<Row>`
      select venue.id, venue.slug, venue.name, venue.locality,
        city.slug as "citySlug", city.name as "cityName", city.state as "cityState",
        ST_Y(venue.location::geometry) as lat, ST_X(venue.location::geometry) as lng,
        ${distance} as meters,
        courts.count as courts, courts.price,
        array(select distinct unnest(court.sports) from court where ${playable}) as sports,
        ${coverPhotoKey} as "photoKey"
      from venue
      join city on city.id = venue.city_id
      cross join lateral (
        select count(*)::int as count,
          min(least(court.base_price_per_hour_paise, (
            select min(price_rule.price_paise) from price_rule
            where price_rule.court_id = court.id and price_rule.unit = 'PER_HOUR'
          )))::int as price
        from court where ${playable}
      ) as courts
      where venue.is_active and venue.deleted_at is null and courts.count > 0
        and ST_DWithin(venue.location, ${here}, ${radiusKm * 1000})
        ${after ? sql`and (${distance}, venue.id) > (${after.meters}, ${after.id}::uuid)` : sql``}
      order by meters, venue.id
      limit ${limit}
    `.execute(this.db);
    return rows;
  }
}
