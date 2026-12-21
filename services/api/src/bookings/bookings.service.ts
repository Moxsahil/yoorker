import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  HOLD_MINUTES,
  type Booking,
  type CreateBooking,
  type MyBookings,
  type MyBookingsQuery,
} from "@yoorker/contracts";
import type { Database, Db } from "@yoorker/db";
import { sql, type Kysely } from "kysely";
import { canSeeVenue, MembershipService } from "../auth/membership.service";
import type { Actor } from "../common/actor";
import { CLOCK, type Clock } from "../common/clock";
import { decodeCursor, encodeCursor } from "../common/cursor";
import { DB } from "../database/database.module";
import { hasPaymentOrder } from "../payments/being-paid";
import { coverPhotoKey, coverPhotoUrl } from "../photos/cover-photo";
import { PHOTO_STORAGE, type PhotoStorage } from "../photos/photo-storage";
import { quote } from "../pricing/pricing";
import { packagePriceFor } from "../pricing/pricing.service";
import { utcToLocal } from "../schedule/local-time";
import { startsForDay } from "../schedule/schedule-rules";
import { SlotsService } from "../slots/slots.service";

const JUST_TAKEN = "Just taken. Pick another time.";

type BookingRow = Awaited<ReturnType<ReturnType<typeof selectBookings>["executeTakeFirstOrThrow"]>>;

function selectBookings(db: Kysely<Database>) {
  return db
    .selectFrom("booking")
    .innerJoin("court", "court.id", "booking.court_id")
    .innerJoin("venue", "venue.id", "court.venue_id")
    .select([
      "booking.id",
      "booking.number",
      "booking.court_id as courtId",
      "court.venue_id as venueId",
      "venue.organisation_id as organisationId",
      "venue.timezone",
      sql<Date>`lower(booking.during)`.as("startsAt"),
      sql<Date>`upper(booking.during)`.as("endsAt"),
      "booking.minutes",
      "booking.sport",
      "booking.status",
      "booking.payment_status as paymentStatus",
      "booking.source",
      "booking.hold_expires_at as holdExpiresAt",
      "booking.player_id as playerId",
      "booking.price_paise as pricePaise",
      "booking.price_source as priceSource",
      "booking.price_rule_name as priceRuleName",
      "booking.idempotency_key as idempotencyKey",
      "booking.created_at as createdAt",
    ]);
}

const upcoming = (now: Date) =>
  sql<boolean>`upper(booking.during) > ${now} and (booking.status = 'CONFIRMED' or (booking.status = 'HELD' and (booking.hold_expires_at > ${now} or ${hasPaymentOrder})))`;

/** A cancelled online hold that was never paid is an abandoned checkout, not a booking. */
const past = (now: Date) =>
  sql<boolean>`(booking.status in ('COMPLETED', 'NO_SHOW') or (booking.status = 'CONFIRMED' and upper(booking.during) <= ${now}) or (booking.status = 'CANCELLED' and (booking.source <> 'ONLINE' or booking.payment_status <> 'NOT_PAID')))`;

export const bookingReference = (number: string | number) =>
  `BK-${String(number).padStart(5, "0")}`;

function toBooking(row: BookingRow): Booking {
  const start = utcToLocal(row.startsAt, row.timezone);
  return {
    id: row.id,
    reference: bookingReference(row.number),
    courtId: row.courtId,
    venueId: row.venueId,
    date: start.slice(0, 10),
    start: start.slice(11),
    end: utcToLocal(row.endsAt, row.timezone).slice(11),
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    minutes: row.minutes,
    sport: row.sport as Booking["sport"],
    status: row.status,
    paymentStatus: row.paymentStatus,
    source: row.source,
    holdExpiresAt: row.holdExpiresAt?.toISOString() ?? null,
    pricePaise: row.pricePaise,
    priceSource: row.priceSource,
    priceRuleName: row.priceRuleName,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class BookingsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly slots: SlotsService,
    private readonly memberships: MembershipService,
    @Inject(PHOTO_STORAGE) private readonly storage: PhotoStorage,
  ) {}

  async hold(
    actor: Actor,
    courtId: string,
    input: CreateBooking,
  ): Promise<{ booking: Booking; created: boolean }> {
    const earlier = await this.byIdempotencyKey(actor, input.idempotencyKey);
    if (earlier) return { booking: this.sameRequest(earlier, courtId, input), created: false };

    const court = await this.db
      .selectFrom("court")
      .innerJoin("venue", "venue.id", "court.venue_id")
      .select(["court.id", "court.sports", "venue.timezone"])
      .where("court.id", "=", courtId)
      .where("court.is_active", "=", true)
      .where("venue.is_active", "=", true)
      .executeTakeFirst();
    if (!court) throw new NotFoundException("Court not found");

    const sport = input.sport ?? (court.sports.length === 1 ? court.sports[0] : undefined);
    if (!sport) throw new BadRequestException("Pick a sport for this court");
    if (!court.sports.includes(sport)) {
      throw new BadRequestException(`This court doesn't offer ${sport}`);
    }

    const now = this.clock.now();
    this.slots.requireDate(input.date, court.timezone, now);
    await this.slots.requireBookingLength(court.id, input.minutes, sport);

    const calendar = await this.slots.calendar(
      court.id,
      court.timezone,
      input.date,
      input.date,
      now,
    );
    const slot = startsForDay(calendar, input.date, input.minutes).find(
      (s) => s.startsAt.getTime() === Date.parse(input.startsAt),
    );
    if (!slot) throw new BadRequestException("That isn't a start time of this court");
    if (slot.startsAt.getTime() <= now.getTime()) {
      throw new BadRequestException("That time has already started");
    }

    const price = quote(calendar.book, {
      date: input.date,
      startMinute: slot.startMinute,
      minutes: input.minutes,
      packagePricePaise: await packagePriceFor(this.db, court.id, input.minutes, sport),
    });
    if (!price) throw new BadRequestException("This time has no price, so it can't be booked");

    try {
      const { id } = await this.db.transaction().execute(async (trx) => {
        await trx
          .updateTable("booking")
          .set({ status: "EXPIRED" })
          .where("court_id", "=", court.id)
          .where("status", "=", "HELD")
          .where("hold_expires_at", "<=", now)
          .where(({ not }) => not(hasPaymentOrder))
          .where(sql<boolean>`during && tstzrange(${slot.startsAt}, ${slot.endsAt}, '[)')`)
          .execute();
        return trx
          .insertInto("booking")
          .values({
            court_id: court.id,
            during: sql<string>`tstzrange(${slot.startsAt}, ${slot.endsAt}, '[)')`,
            minutes: input.minutes,
            sport,
            source: "ONLINE",
            hold_expires_at: new Date(now.getTime() + HOLD_MINUTES * 60_000),
            player_id: actor.userId,
            price_paise: price.pricePaise,
            price_source: price.source,
            price_rule_name:
              price.ruleName ?? (price.parts.length === 1 ? price.parts[0]!.ruleName : null),
            idempotency_key: input.idempotencyKey,
            created_by: actor.userId,
          })
          .returning("id")
          .executeTakeFirstOrThrow();
      });
      return { booking: toBooking(await this.row(id)), created: true };
    } catch (err) {
      const { code, constraint } = err as { code?: string; constraint?: string };
      if (code === "23P01") throw new ConflictException(JUST_TAKEN);
      if (code === "YK001") throw new ConflictException("That time is blocked. Pick another time.");
      if (constraint === "booking_idempotency_unique") {
        const raced = await this.byIdempotencyKey(actor, input.idempotencyKey);
        if (raced) return { booking: this.sameRequest(raced, courtId, input), created: false };
      }
      throw err;
    }
  }

  async get(actor: Actor, bookingId: string): Promise<Booking> {
    const row = await selectBookings(this.db)
      .where("booking.id", "=", bookingId)
      .executeTakeFirst();
    if (!row || !(await this.canSee(actor, row))) throw new NotFoundException("Booking not found");
    return toBooking(row);
  }

  async mine(actor: Actor, query: MyBookingsQuery): Promise<MyBookings> {
    const now = this.clock.now();
    const order = query.when === "upcoming" ? "asc" : "desc";
    let rows = selectBookings(this.db)
      .innerJoin("city", "city.id", "venue.city_id")
      .select([
        "court.name as courtName",
        "venue.slug as venueSlug",
        "venue.name as venueName",
        "venue.locality as venueLocality",
        "city.name as cityName",
        coverPhotoKey.as("photoKey"),
      ])
      .where("booking.player_id", "=", actor.userId)
      .where(query.when === "upcoming" ? upcoming(now) : past(now));
    if (query.cursor) {
      const { startsAt, id } = decodeCursor(query.cursor);
      rows = rows.where(
        order === "asc"
          ? sql<boolean>`(lower(booking.during), booking.id) > (${startsAt}::timestamptz, ${id}::uuid)`
          : sql<boolean>`(lower(booking.during), booking.id) < (${startsAt}::timestamptz, ${id}::uuid)`,
      );
    }
    const found = await rows
      .orderBy(sql`lower(booking.during)`, order)
      .orderBy("booking.id", order)
      .limit(query.limit + 1)
      .execute();
    const page = found.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: page.map((row) => ({
        ...toBooking(row),
        courtName: row.courtName,
        venue: {
          slug: row.venueSlug,
          name: row.venueName,
          locality: row.venueLocality,
          city: row.cityName,
          photo: coverPhotoUrl(this.storage, row.photoKey),
        },
      })),
      nextCursor: found.length > query.limit && last ? encodeCursor(last.startsAt, last.id) : null,
    };
  }

  async cancelHold(actor: Actor, bookingId: string): Promise<Booking> {
    const cancelled = await this.db
      .updateTable("booking")
      .set({ status: "CANCELLED" })
      .where("id", "=", bookingId)
      .where("player_id", "=", actor.userId)
      .where("status", "=", "HELD")
      .returning("id")
      .executeTakeFirst();
    if (cancelled) return toBooking(await this.row(cancelled.id));
    const row = await selectBookings(this.db)
      .where("booking.id", "=", bookingId)
      .executeTakeFirst();
    if (!row || row.playerId !== actor.userId) throw new NotFoundException("Booking not found");
    throw new ConflictException("Only a booking still being booked can be cancelled here");
  }

  private async canSee(actor: Actor, row: BookingRow): Promise<boolean> {
    if (row.playerId === actor.userId) return true;
    const membership = await this.memberships
      .requireRole(actor.userId, row.organisationId, ["OWNER", "MANAGER", "STAFF"])
      .catch(() => null);
    return membership !== null && canSeeVenue(membership, row.venueId);
  }

  private row(id: string): Promise<BookingRow> {
    return selectBookings(this.db).where("booking.id", "=", id).executeTakeFirstOrThrow();
  }

  private byIdempotencyKey(actor: Actor, key: string) {
    return selectBookings(this.db)
      .where("booking.created_by", "=", actor.userId)
      .where("booking.idempotency_key", "=", key)
      .executeTakeFirst();
  }

  private sameRequest(row: BookingRow, courtId: string, input: CreateBooking): Booking {
    const booking = toBooking(row);
    const same =
      booking.courtId === courtId &&
      Date.parse(booking.startsAt) === Date.parse(input.startsAt) &&
      booking.minutes === input.minutes &&
      (input.sport === undefined || booking.sport === input.sport);
    if (!same)
      throw new ConflictException("This idempotency key was already used for another booking");
    return booking;
  }
}
