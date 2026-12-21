import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  CHECK_IN_EARLY_MINUTES,
  type Arrivals,
  type BookingCalendar,
  type BookingCalendarQuery,
  type BookingList,
  type BookingListQuery,
  type CheckInInput,
  type CustomerLookup,
  type DeskBooking,
  type DeskBookingInput,
  type DeskSlots,
  type DeskSlotsQuery,
  type LiveBoard,
} from "@yoorker/contracts";
import type { BookingStatus, Database, Db, MemberRole, StaffAccess } from "@yoorker/db";
import { sql, type Kysely, type Updateable } from "kysely";
import { AuditService } from "../audit/audit.service";
import { canSeeVenue, MembershipService } from "../auth/membership.service";
import type { Actor } from "../common/actor";
import { CLOCK, type Clock } from "../common/clock";
import { DB } from "../database/database.module";
import { hasPaymentOrder } from "../payments/being-paid";
import { addDays, quote } from "../pricing/pricing";
import { packagePriceFor } from "../pricing/pricing.service";
import { localToUtc, utcToLocal } from "../schedule/local-time";
import { startsForDay } from "../schedule/schedule-rules";
import { slotsForDay } from "../slots/slot-grid";
import { SlotsService } from "../slots/slots.service";
import { courtNow } from "./live-board";

const ANY_MEMBER: readonly MemberRole[] = ["OWNER", "MANAGER", "STAFF"];

const JUST_TAKEN = "Just taken. Pick another time.";

export interface DeskAccess {
  organisationId: string;
  timezone: string;
  /** Owners and managers see players' full phone numbers; staff see them masked. */
  fullPhones: boolean;
  money: boolean;
}

export type DeskRow = Awaited<ReturnType<ReturnType<typeof selectDesk>["executeTakeFirstOrThrow"]>>;

export function selectDesk(db: Kysely<Database>, venueId: string, now: Date) {
  return db
    .selectFrom("booking")
    .innerJoin("court", "court.id", "booking.court_id")
    .leftJoin("app_user", "app_user.id", "booking.player_id")
    .leftJoin("app_user as checker", "checker.id", "booking.checked_in_by")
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
      "booking.discount_paise as discountPaise",
      "booking.payment_mode as paymentMode",
      "booking.price_source as priceSource",
      "booking.price_rule_name as priceRuleName",
      "booking.created_at as createdAt",
      "booking.status_changed_at as statusChangedAt",
      "booking.checked_in_at as checkedInAt",
      "checker.name as checkedInBy",
    ])
    .where("court.venue_id", "=", venueId)
    .where("booking.status", "!=", "EXPIRED")
    .where((eb) =>
      eb.or([
        eb("booking.status", "!=", "HELD"),
        eb("booking.hold_expires_at", ">", now),
        hasPaymentOrder,
      ]),
    );
}

/** "+919811100042" → "+91 98••• ••042": enough to match a player at the gate, not to call them. */
export function maskPhone(phone: string): string {
  const india = /^\+91(\d{10})$/.exec(phone);
  if (india) return `+91 ${india[1]!.slice(0, 2)}••• ••${india[1]!.slice(7)}`;
  return `${phone.slice(0, 3)}•••${phone.slice(-3)}`;
}

export function toDesk(row: DeskRow, access: DeskAccess): DeskBooking {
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
    discountPaise: row.discountPaise,
    paymentMode: row.paymentMode,
    priceSource: row.priceSource,
    priceRuleName: row.priceRuleName,
    createdAt: row.createdAt.toISOString(),
    statusChangedAt: row.statusChangedAt.toISOString(),
    checkedInAt: row.checkedInAt?.toISOString() ?? null,
    checkedInBy: row.checkedInAt ? (row.checkedInBy ?? "Staff") : null,
  };
}

const ENDED: Partial<Record<BookingStatus, string>> = {
  HELD: "The player is still paying for this booking",
  CANCELLED: "This booking was cancelled",
  NO_SHOW: "This booking is marked as a no-show",
  COMPLETED: "This booking is already completed",
  EXPIRED: "This booking was never paid for",
};

export const GATE: readonly StaffAccess[] = ["bookings", "checkin"];

const clock12 = (iso: Date, timezone: string) => {
  const time = utcToLocal(iso, timezone).slice(11);
  const h = Number(time.slice(0, 2));
  return `${h % 12 || 12}:${time.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
};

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
    private readonly slots: SlotsService,
    private readonly audit: AuditService,
  ) {}

  /** Start times for a walk-in or phone booking: like the player's, plus the one under way now. */
  async freeSlots(actor: Actor, venueId: string, query: DeskSlotsQuery): Promise<DeskSlots> {
    const access = await this.access(actor, venueId);
    const court = await this.deskCourt(venueId, query.courtId);
    const now = this.clock.now();
    this.slots.requireDate(query.date, access.timezone, now);
    await this.slots.requireBookingLength(court.id, query.minutes, query.sport);
    const calendar = await this.slots.calendar(
      court.id,
      access.timezone,
      query.date,
      query.date,
      now,
    );
    const packagePrice = await packagePriceFor(this.db, court.id, query.minutes, query.sport);
    const slots = slotsForDay(calendar, query.date, query.minutes, packagePrice, now)
      .filter((slot) => Date.parse(slot.endsAt) > now.getTime())
      .map((slot) =>
        slot.status === "PAST"
          ? { ...slot, status: "FREE" as const, started: true }
          : { ...slot, started: false },
      );
    return {
      courtId: court.id,
      date: query.date,
      minutes: query.minutes,
      timezone: access.timezone,
      slots,
    };
  }

  /**
   * A walk-in or phone booking (TURF-305): confirmed at once, priced by the court's rules less
   * the desk's discount, and kept apart from other bookings and blocks by the database.
   */
  async create(
    actor: Actor,
    venueId: string,
    input: DeskBookingInput,
  ): Promise<{ booking: DeskBooking; created: boolean }> {
    const access = await this.access(actor, venueId);
    const now = this.clock.now();
    const earlier = await this.byKey(actor, venueId, input.idempotencyKey, now);
    if (earlier) return { booking: toDesk(earlier, access), created: false };

    const court = await this.deskCourt(venueId, input.courtId);
    const sport = input.sport ?? (court.sports.length === 1 ? court.sports[0] : undefined);
    if (!sport) throw new BadRequestException("Pick a sport for this court");
    if (!court.sports.includes(sport)) {
      throw new BadRequestException(`This court doesn't offer ${sport}`);
    }
    this.slots.requireDate(input.date, access.timezone, now);
    await this.slots.requireBookingLength(court.id, input.minutes, sport);

    const calendar = await this.slots.calendar(
      court.id,
      access.timezone,
      input.date,
      input.date,
      now,
    );
    const slot = startsForDay(calendar, input.date, input.minutes).find(
      (s) => s.startsAt.getTime() === Date.parse(input.startsAt),
    );
    if (!slot) throw new BadRequestException("That isn't a start time of this court");
    if (slot.endsAt.getTime() <= now.getTime()) {
      throw new BadRequestException("That time is already over");
    }
    const atTheGate =
      input.source === "WALK_IN" && input.paid && slot.startsAt.getTime() <= now.getTime();
    const price = quote(calendar.book, {
      date: input.date,
      startMinute: slot.startMinute,
      minutes: input.minutes,
      packagePricePaise: await packagePriceFor(this.db, court.id, input.minutes, sport),
    });
    if (!price) throw new BadRequestException("This time has no price, so it can't be booked");
    if (input.discountPaise > price.pricePaise) {
      throw new BadRequestException("The discount can't be more than the price");
    }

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
            source: input.source,
            status: "CONFIRMED",
            payment_status: input.paid ? "PAID" : "NOT_PAID",
            payment_mode: input.paid ? input.paymentMode : null,
            player_name: input.playerName,
            player_phone: input.playerPhone,
            price_paise: price.pricePaise - input.discountPaise,
            discount_paise: input.discountPaise,
            price_source: price.source,
            price_rule_name:
              price.ruleName ?? (price.parts.length === 1 ? price.parts[0]!.ruleName : null),
            idempotency_key: input.idempotencyKey,
            created_by: actor.userId,
            ...(atTheGate ? { checked_in_at: now, checked_in_by: actor.userId } : {}),
          })
          .returning("id")
          .executeTakeFirstOrThrow();
      });
      const row = await selectDesk(this.db, venueId, now)
        .where("booking.id", "=", id)
        .executeTakeFirstOrThrow();
      return { booking: toDesk(row, access), created: true };
    } catch (err) {
      const { code, constraint } = err as { code?: string; constraint?: string };
      if (code === "23P01") throw new ConflictException(JUST_TAKEN);
      if (code === "YK001") throw new ConflictException("That time is blocked. Pick another time.");
      if (constraint === "booking_idempotency_unique") {
        const raced = await this.byKey(actor, venueId, input.idempotencyKey, now);
        if (raced) return { booking: toDesk(raced, access), created: false };
        throw new ConflictException("That request key was already used for another booking");
      }
      throw err;
    }
  }

  async arrivals(actor: Actor, venueId: string): Promise<Arrivals> {
    const access = await this.access(actor, venueId, GATE);
    const now = this.clock.now();
    const today = utcToLocal(now, access.timezone).slice(0, 10);
    const rows = await selectDesk(this.db, venueId, now)
      .where("booking.status", "in", ["CONFIRMED", "COMPLETED", "NO_SHOW"])
      .where(sql<boolean>`lower(booking.during) >= ${localToUtc(today, 0, access.timezone)}`)
      .where(
        sql<boolean>`lower(booking.during) < ${localToUtc(addDays(today, 1), 0, access.timezone)}`,
      )
      .orderBy(sql`lower(booking.during)`)
      .orderBy("court.name")
      .execute();
    return {
      venueId,
      timezone: access.timezone,
      date: today,
      bookings: rows.map((row) => toDesk(row, access)),
    };
  }

  async live(actor: Actor, venueId: string): Promise<LiveBoard> {
    const access = await this.access(actor, venueId, GATE);
    const now = this.clock.now();
    const today = utcToLocal(now, access.timezone).slice(0, 10);
    const from = localToUtc(addDays(today, -1), 0, access.timezone);
    const to = localToUtc(addDays(today, 2), 0, access.timezone);
    const [courts, windows, blocks, bookings] = await Promise.all([
      this.db
        .selectFrom("court")
        .select(["id", "name", "sports", "is_active as isActive"])
        .where("venue_id", "=", venueId)
        .orderBy("created_at")
        .execute(),
      this.db
        .selectFrom("opening_hours")
        .innerJoin("court", "court.id", "opening_hours.court_id")
        .select([
          "opening_hours.court_id as courtId",
          "opening_hours.weekday",
          "opening_hours.opens_minute as opensMinute",
          "opening_hours.closes_minute as closesMinute",
        ])
        .where("court.venue_id", "=", venueId)
        .execute(),
      this.db
        .selectFrom("blackout")
        .innerJoin("court", "court.id", "blackout.court_id")
        .select([
          "blackout.court_id as courtId",
          sql<Date>`lower(blackout.during)`.as("startsAt"),
          sql<Date>`upper(blackout.during)`.as("endsAt"),
          "blackout.reason",
          "blackout.note",
        ])
        .where("court.venue_id", "=", venueId)
        .where(sql<boolean>`blackout.during && tstzrange(${from}, ${to}, '[)')`)
        .execute(),
      selectDesk(this.db, venueId, now)
        .where("booking.status", "in", ["CONFIRMED", "HELD", "COMPLETED"])
        .where(sql<boolean>`booking.during && tstzrange(${from}, ${to}, '[)')`)
        .orderBy(sql`lower(booking.during)`)
        .execute(),
    ]);
    return {
      venueId,
      timezone: access.timezone,
      date: today,
      now: now.toISOString(),
      courts: courts.map((court) => {
        const live = courtNow({
          now,
          today,
          timezone: access.timezone,
          isActive: court.isActive,
          windows: windows.filter((w) => w.courtId === court.id),
          blocks: blocks.filter((b) => b.courtId === court.id),
          bookings: bookings.filter((b) => b.courtId === court.id),
        });
        return {
          id: court.id,
          name: court.name,
          sports: court.sports as LiveBoard["courts"][number]["sports"],
          isActive: court.isActive,
          state: live.state,
          until: live.until?.toISOString() ?? null,
          unavailable: live.unavailable,
          block: live.block && { reason: live.block.reason, note: live.block.note },
          booking: live.booking && toDesk(live.booking, access),
          nextFreeAt: live.nextFreeAt?.toISOString() ?? null,
          upNext: live.upNext.map((row) => toDesk(row, access)),
          day: live.day.map((s) => ({
            startsAt: s.startsAt.toISOString(),
            endsAt: s.endsAt.toISOString(),
            kind: s.kind,
          })),
        };
      }),
    };
  }

  async checkIn(
    actor: Actor,
    venueId: string,
    bookingId: string,
    input: CheckInInput,
  ): Promise<DeskBooking> {
    return this.change(actor, venueId, bookingId, "booking.check_in", (row, now, access) => {
      if (row.status === "CONFIRMED" && row.checkedInAt) return null;
      this.requireConfirmed(row);
      const opens = new Date(row.startsAt.getTime() - CHECK_IN_EARLY_MINUTES * 60_000);
      if (now < opens) {
        throw new ConflictException(
          `Too early to check in. Check-in opens at ${clock12(opens, access.timezone)}`,
        );
      }
      if (now >= row.endsAt) {
        throw new ConflictException("This booking has ended. Mark it completed or a no-show");
      }
      const paying = input.paymentMode !== null && row.paymentStatus === "NOT_PAID";
      if (paying && row.source === "ONLINE") {
        throw new BadRequestException("Online bookings are paid online, not at the gate");
      }
      return {
        checked_in_at: now,
        checked_in_by: actor.userId,
        ...(paying ? { payment_status: "PAID" as const, payment_mode: input.paymentMode } : {}),
      };
    });
  }

  async undoCheckIn(actor: Actor, venueId: string, bookingId: string): Promise<DeskBooking> {
    return this.change(actor, venueId, bookingId, "booking.check_in.undo", (row) => {
      if (row.status === "CONFIRMED" && !row.checkedInAt) return null;
      this.requireConfirmed(row);
      return { checked_in_at: null, checked_in_by: null };
    });
  }

  async complete(actor: Actor, venueId: string, bookingId: string): Promise<DeskBooking> {
    return this.change(actor, venueId, bookingId, "booking.complete", (row, now, access) => {
      if (row.status === "COMPLETED") return null;
      this.requireConfirmed(row);
      if (now < row.startsAt) {
        throw new ConflictException(
          `This booking starts at ${clock12(row.startsAt, access.timezone)}. Complete it after that`,
        );
      }
      return { status: "COMPLETED" };
    });
  }

  async noShow(actor: Actor, venueId: string, bookingId: string): Promise<DeskBooking> {
    return this.change(actor, venueId, bookingId, "booking.no_show", (row, now, access) => {
      if (row.status === "NO_SHOW") return null;
      this.requireConfirmed(row);
      if (row.checkedInAt) {
        throw new ConflictException("They checked in. Undo the check-in first");
      }
      if (now < row.startsAt) {
        throw new ConflictException(
          `This booking starts at ${clock12(row.startsAt, access.timezone)}. Wait until then`,
        );
      }
      return { status: "NO_SHOW" };
    });
  }

  // Row lock: two staff tapping the same booking at once must not both win.
  private async change(
    actor: Actor,
    venueId: string,
    bookingId: string,
    action: string,
    decide: (row: DeskRow, now: Date, access: DeskAccess) => Updateable<Database["booking"]> | null,
  ): Promise<DeskBooking> {
    const access = await this.access(actor, venueId, GATE);
    const now = this.clock.now();
    await this.db.transaction().execute(async (trx) => {
      const locked = await trx
        .selectFrom("booking")
        .innerJoin("court", "court.id", "booking.court_id")
        .select("booking.id")
        .where("booking.id", "=", bookingId)
        .where("court.venue_id", "=", venueId)
        .forUpdate("booking")
        .executeTakeFirst();
      if (!locked) throw new NotFoundException("Booking not found");
      const before = await selectDesk(trx, venueId, now)
        .where("booking.id", "=", bookingId)
        .executeTakeFirst();
      if (!before) throw new ConflictException(ENDED.EXPIRED);
      const set = decide(before, now, access);
      if (!set) return;
      await trx.updateTable("booking").set(set).where("id", "=", bookingId).execute();
      const snapshot = (row: DeskRow) => ({
        status: row.status,
        paymentStatus: row.paymentStatus,
        paymentMode: row.paymentMode,
        checkedInAt: row.checkedInAt?.toISOString() ?? null,
      });
      const after = await selectDesk(trx, venueId, now)
        .where("booking.id", "=", bookingId)
        .executeTakeFirstOrThrow();
      await this.audit.record(trx, actor, {
        organisationId: access.organisationId,
        action,
        entityType: "booking",
        entityId: bookingId,
        before: snapshot(before),
        after: snapshot(after),
      });
    });
    const row = await selectDesk(this.db, venueId, now)
      .where("booking.id", "=", bookingId)
      .executeTakeFirstOrThrow();
    return toDesk(row, access);
  }

  private requireConfirmed(row: DeskRow) {
    const ended = ENDED[row.status];
    if (ended) throw new ConflictException(ended);
  }

  /** A returning player's name, found by phone across the organisation's venues. */
  async lookup(actor: Actor, venueId: string, phone: string): Promise<CustomerLookup> {
    const access = await this.access(actor, venueId);
    const found = await this.db
      .selectFrom("booking")
      .innerJoin("court", "court.id", "booking.court_id")
      .innerJoin("venue", "venue.id", "court.venue_id")
      .leftJoin("app_user", "app_user.id", "booking.player_id")
      .select([
        sql<string | null>`coalesce(booking.player_name, app_user.name)`.as("name"),
        sql<Date>`lower(booking.during)`.as("startsAt"),
        sql<number>`count(*) over ()`.as("bookings"),
      ])
      .where("venue.organisation_id", "=", access.organisationId)
      .where(sql<boolean>`coalesce(booking.player_phone, app_user.phone) = ${phone}`)
      .where("booking.status", "not in", ["EXPIRED", "HELD"])
      .orderBy(sql`lower(booking.during)`, "desc")
      .limit(1)
      .executeTakeFirst();
    return {
      phone: access.fullPhones ? phone : maskPhone(phone),
      name: found?.name ?? null,
      bookings: found ? Number(found.bookings) : 0,
      lastPlayedOn: found ? utcToLocal(found.startsAt, access.timezone).slice(0, 10) : null,
    };
  }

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

  async access(
    actor: Actor,
    venueId: string,
    areas: readonly StaffAccess[] = ["bookings"],
  ): Promise<DeskAccess> {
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
    if (membership.role === "STAFF" && !areas.some((area) => membership.access.includes(area))) {
      throw new ForbiddenException(
        areas.includes("checkin")
          ? "You don't have access to check-in"
          : "You don't have access to bookings",
      );
    }
    return {
      organisationId: venue.organisationId,
      timezone: venue.timezone,
      fullPhones: membership.role !== "STAFF",
      money: membership.role === "OWNER" || membership.access.includes("earnings"),
    };
  }

  private async deskCourt(venueId: string, courtId: string) {
    const court = await this.db
      .selectFrom("court")
      .select(["id", "sports"])
      .where("id", "=", courtId)
      .where("venue_id", "=", venueId)
      .where("is_active", "=", true)
      .executeTakeFirst();
    if (!court) throw new NotFoundException("Court not found");
    return court;
  }

  private byKey(actor: Actor, venueId: string, key: string, now: Date) {
    return selectDesk(this.db, venueId, now)
      .where("booking.created_by", "=", actor.userId)
      .where("booking.idempotency_key", "=", key)
      .executeTakeFirst();
  }
}
