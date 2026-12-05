import { Inject, Injectable } from "@nestjs/common";
import type {
  ActivityKind,
  OverviewCourt,
  OverviewPeriod,
  OverviewQuery,
  VenueOverview,
} from "@yoorker/contracts";
import type { Db } from "@yoorker/db";
import { sql, type RawBuilder } from "kysely";
import type { Actor } from "../common/actor";
import { CLOCK, type Clock } from "../common/clock";
import { DB } from "../database/database.module";
import { addDays } from "../pricing/pricing";
import { localToUtc, utcToLocal } from "../schedule/local-time";
import { DeskService, GATE, selectDesk, toDesk } from "./desk.service";

const UPCOMING_DAYS = 7;
const UP_NEXT = 5;
const ACTIVITY_ITEMS = 8;
const ACTIVITY_DAYS = 30;
const DAY_MS = 86_400_000;

// Backing out at checkout cancels a hold nobody paid for. That isn't a cancelled booking.
const CANCELLED = sql<boolean>`(booking.status = 'CANCELLED' and (booking.source <> 'ONLINE' or booking.payment_status <> 'NOT_PAID'))`;
const STANDING = sql<boolean>`booking.status in ('CONFIRMED', 'COMPLETED', 'NO_SHOW')`;

const count = (where: RawBuilder<boolean>) => sql<number>`(count(*) filter (where ${where}))::int`;
const paise = (where: RawBuilder<boolean>) =>
  sql<number>`coalesce(sum(booking.price_paise) filter (where ${where}), 0)::int`;

interface Range {
  from: string;
  to: string;
  days: number;
}

interface Group {
  day: string;
  hour: number;
  courtId: string;
  bookings: number;
  cancelled: number;
  noShows: number;
  atDesk: number;
  minutes: number;
  collected: number;
  toCollect: number;
  refunded: number;
}

interface People {
  customers: number;
  newCustomers: number;
}

const daysIn = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;

function summarise(groups: Group[], range: Range, people: People, money: boolean): OverviewPeriod {
  const rows = groups.filter((g) => g.day >= range.from && g.day <= range.to);
  const sum = (pick: (g: Group) => number) => rows.reduce((total, g) => total + pick(g), 0);
  const courts = new Map<string, OverviewCourt>();
  for (const g of rows) {
    const court = courts.get(g.courtId) ?? {
      courtId: g.courtId,
      bookings: 0,
      bookedMinutes: 0,
      collectedPaise: money ? 0 : null,
    };
    court.bookings += g.bookings;
    court.bookedMinutes += g.minutes;
    if (court.collectedPaise !== null) court.collectedPaise += g.collected;
    courts.set(g.courtId, court);
  }
  return {
    ...range,
    bookings: sum((g) => g.bookings),
    cancelled: sum((g) => g.cancelled),
    noShows: sum((g) => g.noShows),
    atDesk: sum((g) => g.atDesk),
    bookedMinutes: sum((g) => g.minutes),
    customers: people.customers,
    newCustomers: people.newCustomers,
    money: money
      ? {
          collectedPaise: sum((g) => g.collected),
          toCollectPaise: sum((g) => g.toCollect),
          refundedPaise: sum((g) => g.refunded),
        }
      : null,
    courts: [...courts.values()],
  };
}

function points<K extends string | number>(
  groups: Group[],
  key: (g: Group) => K,
  money: boolean,
): { key: K; bookings: number; collectedPaise: number | null }[] {
  const totals = new Map<K, { bookings: number; collected: number }>();
  for (const g of groups) {
    const point = totals.get(key(g)) ?? { bookings: 0, collected: 0 };
    point.bookings += g.bookings;
    point.collected += g.collected;
    totals.set(key(g), point);
  }
  return [...totals]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, point]) => ({
      key: k,
      bookings: point.bookings,
      collectedPaise: money ? point.collected : null,
    }));
}

@Injectable()
export class OverviewService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly desk: DeskService,
  ) {}

  async overview(actor: Actor, venueId: string, query: OverviewQuery): Promise<VenueOverview> {
    const access = await this.desk.access(actor, venueId, GATE);
    const timezone = access.timezone;
    const now = this.clock.now();
    const today = utcToLocal(now, timezone).slice(0, 10);
    const days = daysIn(query.from, query.to);
    const current: Range = { from: query.from, to: query.to, days };
    const previous: Range = { from: addDays(query.from, -days), to: addDays(query.from, -1), days };
    const end = localToUtc(addDays(current.to, 1), 0, timezone);

    const [groups, people, todays, upcoming, next, activity] = await Promise.all([
      this.groups(venueId, timezone, localToUtc(previous.from, 0, timezone), end),
      this.people(venueId, timezone, current, previous, end),
      selectDesk(this.db, venueId, now)
        .where(STANDING)
        .where(sql<boolean>`lower(booking.during) >= ${localToUtc(today, 0, timezone)}`)
        .where(sql<boolean>`lower(booking.during) < ${localToUtc(addDays(today, 1), 0, timezone)}`)
        .orderBy(sql`lower(booking.during)`)
        .orderBy("court.name")
        .execute(),
      this.db
        .selectFrom("booking")
        .innerJoin("court", "court.id", "booking.court_id")
        .select([
          sql<number>`count(*)::int`.as("count"),
          count(sql`booking.payment_status = 'NOT_PAID'`).as("notPaid"),
        ])
        .where("court.venue_id", "=", venueId)
        .where("booking.status", "=", "CONFIRMED")
        .where(sql<boolean>`lower(booking.during) >= ${now}`)
        .where(
          sql<boolean>`lower(booking.during) < ${new Date(now.getTime() + UPCOMING_DAYS * DAY_MS)}`,
        )
        .executeTakeFirstOrThrow(),
      selectDesk(this.db, venueId, now)
        .where("booking.status", "=", "CONFIRMED")
        .where(sql<boolean>`lower(booking.during) >= ${now}`)
        .orderBy(sql`lower(booking.during)`)
        .orderBy("booking.id")
        .limit(UP_NEXT)
        .execute(),
      this.activity(venueId, new Date(now.getTime() - ACTIVITY_DAYS * DAY_MS)),
    ]);

    const ids = activity.map((e) => e.id);
    const rows = ids.length
      ? await selectDesk(this.db, venueId, now).where("booking.id", "in", ids).execute()
      : [];
    const byId = new Map(rows.map((row) => [row.id, row]));
    const inCurrent = groups.filter((g) => g.day >= current.from && g.day <= current.to);
    const waiting = todays.filter((b) => b.status === "CONFIRMED" && !b.checkedInAt);

    return {
      venueId,
      timezone,
      now: now.toISOString(),
      current: {
        ...summarise(groups, current, people.current, access.money),
        byDay: points(inCurrent, (g) => g.day, access.money).map(({ key, ...point }) => ({
          date: key,
          ...point,
        })),
        byHour: points(inCurrent, (g) => g.hour, access.money).map(({ key, ...point }) => ({
          hour: key,
          ...point,
        })),
      },
      previous: summarise(groups, previous, people.previous, access.money),
      today: {
        date: today,
        bookings: todays.length,
        checkedIn: todays.filter((b) => b.checkedInAt).length,
        toCome: waiting.filter((b) => b.startsAt > now).length,
        unpaid: todays
          .filter(
            (b) =>
              b.paymentStatus === "NOT_PAID" &&
              (b.status === "CONFIRMED" || b.status === "COMPLETED"),
          )
          .map((row) => toDesk(row, access)),
      },
      upcoming: {
        nextSevenDays: upcoming.count,
        notPaid: upcoming.notPaid,
        next: next.map((row) => toDesk(row, access)),
      },
      activity: activity.flatMap((e) => {
        const row = byId.get(e.id);
        return row ? [{ kind: e.kind, at: e.at.toISOString(), booking: toDesk(row, access) }] : [];
      }),
    };
  }

  private groups(venueId: string, timezone: string, start: Date, end: Date): Promise<Group[]> {
    const local = sql`(lower(booking.during) at time zone ${timezone})`;
    return this.db
      .selectFrom("booking")
      .innerJoin("court", "court.id", "booking.court_id")
      .select([
        sql<string>`to_char(${local}, 'YYYY-MM-DD')`.as("day"),
        sql<number>`extract(hour from ${local})::int`.as("hour"),
        "booking.court_id as courtId",
        count(STANDING).as("bookings"),
        count(CANCELLED).as("cancelled"),
        count(sql`booking.status = 'NO_SHOW'`).as("noShows"),
        count(sql`${STANDING} and booking.source <> 'ONLINE'`).as("atDesk"),
        sql<number>`coalesce(sum(booking.minutes) filter (where ${STANDING}), 0)::int`.as(
          "minutes",
        ),
        paise(sql`booking.payment_status = 'PAID'`).as("collected"),
        paise(
          sql`booking.payment_status = 'NOT_PAID' and booking.status in ('CONFIRMED', 'COMPLETED')`,
        ).as("toCollect"),
        paise(sql`booking.payment_status = 'REFUNDED'`).as("refunded"),
      ])
      .where("court.venue_id", "=", venueId)
      .where((eb) => eb.or([STANDING, CANCELLED]))
      .where(sql<boolean>`lower(booking.during) >= ${start}`)
      .where(sql<boolean>`lower(booking.during) < ${end}`)
      .groupBy([sql`1`, sql`2`, "booking.court_id"])
      .execute();
  }

  private async people(
    venueId: string,
    timezone: string,
    current: Range,
    previous: Range,
    end: Date,
  ): Promise<{ current: People; previous: People }> {
    const { rows } = await sql<{
      customers: number;
      customersBefore: number;
      newCustomers: number;
      newBefore: number;
    }>`
      with played as (
        select
          coalesce(
            booking.player_phone,
            app_user.phone,
            booking.player_id::text,
            'name:' || lower(btrim(booking.player_name))
          ) as who,
          to_char(lower(booking.during) at time zone ${timezone}, 'YYYY-MM-DD') as day
        from booking
        join court on court.id = booking.court_id
        left join app_user on app_user.id = booking.player_id
        where court.venue_id = ${venueId}
          and ${STANDING}
          and lower(booking.during) < ${end}
      ),
      firsts as (select who, min(day) as first from played group by who)
      select
        (select count(distinct who) from played
          where day between ${current.from} and ${current.to})::int as "customers",
        (select count(distinct who) from played
          where day between ${previous.from} and ${previous.to})::int as "customersBefore",
        (select count(*) from firsts
          where first between ${current.from} and ${current.to})::int as "newCustomers",
        (select count(*) from firsts
          where first between ${previous.from} and ${previous.to})::int as "newBefore"
    `.execute(this.db);
    const found = rows[0]!;
    return {
      current: { customers: found.customers, newCustomers: found.newCustomers },
      previous: { customers: found.customersBefore, newCustomers: found.newBefore },
    };
  }

  private async activity(
    venueId: string,
    since: Date,
  ): Promise<{ id: string; kind: ActivityKind; at: Date }[]> {
    const { rows } = await sql<{ id: string; kind: ActivityKind; at: Date }>`
      select booking.id, event.kind, event.at
      from booking
      join court on court.id = booking.court_id
      cross join lateral (
        values
          ('BOOKED', booking.created_at),
          ('CHECKED_IN', booking.checked_in_at),
          (
            case when booking.status = 'NO_SHOW' or ${CANCELLED} then booking.status::text end,
            booking.status_changed_at
          )
      ) as event (kind, at)
      where court.venue_id = ${venueId}
        and (${STANDING} or ${CANCELLED})
        and event.kind is not null
        and event.at >= ${since}
      order by event.at desc, booking.id desc
      limit ${ACTIVITY_ITEMS}
    `.execute(this.db);
    return rows;
  }
}
