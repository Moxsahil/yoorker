import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type {
  BookingCalendar,
  BookingCalendarQuery,
  BookingList,
  BookingListQuery,
  DeskBooking,
} from "@yoorker/contracts";
import type { Database, Db, MemberRole } from "@yoorker/db";
import { sql, type Kysely } from "kysely";
import { canSeeVenue, MembershipService } from "../auth/membership.service";
import type { Actor } from "../common/actor";
import { CLOCK, type Clock } from "../common/clock";
import { DB } from "../database/database.module";
import { addDays } from "../pricing/pricing";
import { localToUtc, utcToLocal } from "../schedule/local-time";

const ANY_MEMBER: readonly MemberRole[] = ["OWNER", "MANAGER", "STAFF"];

interface DeskAccess {
  timezone: string;
  /** Owners and managers see players' full phone numbers; staff see them masked. */
  fullPhones: boolean;
}

type DeskRow = Awaited<ReturnType<ReturnType<typeof selectDesk>["executeTakeFirstOrThrow"]>>;

function selectDesk(db: Kysely<Database>, venueId: string, now: Date) {
  return db
    .selectFrom("booking")
    .innerJoin("court", "court.id", "booking.court_id")
    .leftJoin("app_user", "app_user.id", "booking.player_id")
    .select([
      "booking.id",
      "booking.number",
      "booking.court_id as courtId",
      "court.name as courtName",
      sql<Date>`lower(booking.during)`.as("startsAt"),
      sql<Date>`upper(booking.during)`.as("endsAt"),
      "booking.minutes",
      "booking.sport",
      "booking.status",
      "booking.payment_status as paymentStatus",
      "booking.source",
      "booking.hold_expires_at as holdExpiresAt",
      sql<string | null>`coalesce(booking.player_name, app_user.name)`.as("playerName"),
      sql<string | null>`coalesce(booking.player_phone, app_user.phone)`.as("playerPhone"),
      "booking.price_paise as pricePaise",
      "booking.price_source as priceSource",
      "booking.price_rule_name as priceRuleName",
      "booking.created_at as createdAt",
      "booking.status_changed_at as statusChangedAt",
    ])
    .where("court.venue_id", "=", venueId)
    .where("booking.status", "!=", "EXPIRED")
    .where((eb) =>
      eb.or([eb("booking.status", "!=", "HELD"), eb("booking.hold_expires_at", ">", now)]),
    );
}

/** "+919811100042" → "+91 98••• ••042": enough to match a player at the gate, not to call them. */
export function maskPhone(phone: string): string {
  const india = /^\+91(\d{10})$/.exec(phone);
  if (india) return `+91 ${india[1]!.slice(0, 2)}••• ••${india[1]!.slice(7)}`;
  return `${phone.slice(0, 3)}•••${phone.slice(-3)}`;
}

function toDesk(row: DeskRow, access: DeskAccess): DeskBooking {
  const start = utcToLocal(row.startsAt, access.timezone);
  const phone = row.playerPhone;
  return {
    id: row.id,
    reference: `BK-${String(row.number).padStart(5, "0")}`,
    courtId: row.courtId,
    courtName: row.courtName,
    date: start.slice(0, 10),
    start: start.slice(11),
    end: utcToLocal(row.endsAt, access.timezone).slice(11),
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    minutes: row.minutes,
    sport: row.sport as DeskBooking["sport"],
    status: row.status,
    paymentStatus: row.paymentStatus,
    source: row.source,
    holdExpiresAt: row.holdExpiresAt?.toISOString() ?? null,
    player: {
      name: row.playerName,
      phone: phone && !access.fullPhones ? maskPhone(phone) : phone,
      phoneMasked: Boolean(phone) && !access.fullPhones,
    },
    pricePaise: row.pricePaise,
    priceSource: row.priceSource,
    priceRuleName: row.priceRuleName,
    createdAt: row.createdAt.toISOString(),
    statusChangedAt: row.statusChangedAt.toISOString(),
  };
}

const encodeCursor = (startsAt: Date, id: string) =>
  Buffer.from(`${startsAt.toISOString()}|${id}`).toString("base64url");

function decodeCursor(cursor: string): { startsAt: string; id: string } {
  const [startsAt, id] = Buffer.from(cursor, "base64url").toString().split("|");
  if (!startsAt || !id || Number.isNaN(Date.parse(startsAt)) || !/^[0-9a-f-]{36}$/.test(id)) {
    throw new BadRequestException("That page link has expired. Search again.");
  }
  return { startsAt, id };
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);

@Injectable()
export class DeskService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly memberships: MembershipService,
  ) {}

  async calendar(
    actor: Actor,
    venueId: string,
    query: BookingCalendarQuery,
  ): Promise<BookingCalendar> {
    const access = await this.access(actor, venueId);
    const rangeStart = localToUtc(query.from, 0, access.timezone);
    const rangeEnd = localToUtc(addDays(query.from, query.days), 0, access.timezone);

    const [courts, bookings, blocks] = await Promise.all([
      this.db
        .selectFrom("court")
        .select(["id", "name", "sports", "is_active as isActive"])
        .where("venue_id", "=", venueId)
        .orderBy("created_at")
        .execute(),
      selectDesk(this.db, venueId, this.clock.now())
        .where(sql<boolean>`lower(booking.during) >= ${rangeStart}`)
        .where(sql<boolean>`lower(booking.during) < ${rangeEnd}`)
        .orderBy(sql`lower(booking.during)`)
        .orderBy("booking.id")
        .execute(),
      this.db
        .selectFrom("blackout")
        .innerJoin("court", "court.id", "blackout.court_id")
        .select([
          "blackout.id",
          "blackout.court_id as courtId",
          sql<Date>`lower(blackout.during)`.as("startsAt"),
          sql<Date>`upper(blackout.during)`.as("endsAt"),
          "blackout.reason",
          "blackout.note",
        ])
        .where("court.venue_id", "=", venueId)
        .where(sql<boolean>`blackout.during && tstzrange(${rangeStart}, ${rangeEnd}, '[)')`)
        .orderBy(sql`lower(blackout.during)`)
        .execute(),
    ]);

    return {
      venueId,
      timezone: access.timezone,
      from: query.from,
      days: query.days,
      courts: courts.map((c) => ({
        ...c,
        sports: c.sports as BookingCalendar["courts"][number]["sports"],
      })),
      bookings: bookings.map((row) => toDesk(row, access)),
      blocks: blocks.map((b) => ({
        id: b.id,
        courtId: b.courtId,
        startsAt: b.startsAt.toISOString(),
        endsAt: b.endsAt.toISOString(),
        from: utcToLocal(b.startsAt, access.timezone),
        to: utcToLocal(b.endsAt, access.timezone),
        reason: b.reason,
        note: b.note,
      })),
    };
  }

  async list(actor: Actor, venueId: string, query: BookingListQuery): Promise<BookingList> {
    const access = await this.access(actor, venueId);
    const now = this.clock.now();
    const today = utcToLocal(now, access.timezone).slice(0, 10);
    const newestFirst = query.when === "past";

    let rows = selectDesk(this.db, venueId, now);
    if (query.when === "today") {
      rows = rows
        .where(sql<boolean>`lower(booking.during) >= ${localToUtc(today, 0, access.timezone)}`)
        .where(
          sql<boolean>`lower(booking.during) < ${localToUtc(addDays(today, 1), 0, access.timezone)}`,
        );
    } else if (query.when === "upcoming") {
      rows = rows.where(sql<boolean>`lower(booking.during) >= ${now}`);
      if (!query.status) rows = rows.where("booking.status", "in", ["CONFIRMED", "HELD"]);
    } else {
      rows = rows.where(sql<boolean>`upper(booking.during) <= ${now}`);
    }
    if (query.courtId) rows = rows.where("booking.court_id", "=", query.courtId);
    if (query.status) rows = rows.where("booking.status", "=", query.status);
    if (query.payment) rows = rows.where("booking.payment_status", "=", query.payment);

    const q = query.q?.trim();
    if (q) {
      const reference = /^bk-?0*(\d{1,12})$/i.exec(q);
      const digits = q.replace(/\D/g, "");
      rows = rows.where((eb) => {
        const matches = [
          eb(sql`coalesce(booking.player_name, app_user.name)`, "ilike", `%${escapeLike(q)}%`),
        ];
        if (reference) matches.push(eb("booking.number", "=", reference[1]!));
        if (/^\d{1,12}$/.test(q)) matches.push(eb("booking.number", "=", q));
        if (digits.length >= 4) {
          matches.push(
            eb(
              sql`regexp_replace(coalesce(booking.player_phone, app_user.phone, ''), '\\D', '', 'g')`,
              "like",
              `%${digits}%`,
            ),
          );
        }
        return eb.or(matches);
      });
    }

    if (query.cursor) {
      const { startsAt, id } = decodeCursor(query.cursor);
      rows = rows.where(
        newestFirst
          ? sql<boolean>`(lower(booking.during), booking.id) < (${startsAt}::timestamptz, ${id}::uuid)`
          : sql<boolean>`(lower(booking.during), booking.id) > (${startsAt}::timestamptz, ${id}::uuid)`,
      );
    }

    const found = await rows
      .orderBy(sql`lower(booking.during)`, newestFirst ? "desc" : "asc")
      .orderBy("booking.id", newestFirst ? "desc" : "asc")
      .limit(query.limit + 1)
      .execute();
    const page = found.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: page.map((row) => toDesk(row, access)),
      nextCursor: found.length > query.limit && last ? encodeCursor(last.startsAt, last.id) : null,
    };
  }

  private async access(actor: Actor, venueId: string): Promise<DeskAccess> {
    const venue = await this.db
      .selectFrom("venue")
      .select(["organisation_id as organisationId", "timezone"])
      .where("id", "=", venueId)
      .where("deleted_at", "is", null)
      .executeTakeFirst();
    if (!venue) throw new NotFoundException("Venue not found");
    const membership = await this.memberships
      .requireRole(actor.userId, venue.organisationId, ANY_MEMBER)
      .catch((err) => {
        // A non-member must not learn the venue exists.
        throw err instanceof NotFoundException ? new NotFoundException("Venue not found") : err;
      });
    if (!canSeeVenue(membership, venueId)) throw new NotFoundException("Venue not found");
    if (membership.role === "STAFF" && !membership.access.includes("bookings")) {
      throw new ForbiddenException("You don't have access to bookings");
    }
    return { timezone: venue.timezone, fullPhones: membership.role !== "STAFF" };
  }
}
