import { useQuery } from "@tanstack/react-query";
import {
  ArrowRightIcon,
  BanIcon,
  Building2Icon,
  CalendarCheckIcon,
  CalendarClockIcon,
  Clock3Icon,
  HistoryIcon,
  IndianRupeeIcon,
  LandPlotIcon,
  PhoneIcon,
  ShieldOffIcon,
  TagIcon,
  UserCheckIcon,
  UserXIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";

import { Link } from "@/kit/framework";
import { PillBars } from "@/components/yoorker/charts";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPercent } from "@/kit/data/format";
import { StatusBadge } from "@/kit/ui-patterns/status-badge";
import { Delta, Widget, WidgetHeader } from "@/kit/widgets/widget";
import { api } from "@/lib/api";
import { bucketsFor, delta, FIRST_HOUR, type Bucket } from "@/lib/metrics";
import type { DateRange } from "@/lib/period";
import { cn } from "@/lib/utils";
import {
  dayLabel,
  inr,
  inrCompact,
  lengthLabel,
  REASON_LABEL,
  type BlockReason,
  type Court,
  type DeskBooking,
  type OverviewActivity,
  type OverviewPeriod,
  type VenueOverview,
} from "@/lib/yoorker";

import { PAYMENT } from "./booking-labels";

export interface Stat {
  label: string;
  value: string;
  icon: LucideIcon;
  delta: number | null;
  invert?: boolean;
  caption: string;
}

const STAT_COLUMNS: Record<number, string> = {
  4: "xl:grid-cols-4",
  5: "xl:grid-cols-5",
  6: "2xl:grid-cols-6",
};

export const clock12 = (time: string) => {
  const h = Number(time.slice(0, 2));
  return `${h % 12 || 12}:${time.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
};

export function StatCards({ stats }: { stats: Stat[] }) {
  return (
    <div className={cn("grid grid-cols-2 gap-4 md:grid-cols-3", STAT_COLUMNS[stats.length])}>
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col gap-2 rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{stat.label}</span>
            <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-foreground">
              <stat.icon className="size-4" />
            </span>
          </div>
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold tracking-tight tabular-nums">
              {stat.value}
            </span>
            <Delta value={stat.delta} invert={stat.invert} className="text-xs" />
          </div>
          <span className="truncate text-xs text-muted-foreground">{stat.caption}</span>
        </div>
      ))}
    </div>
  );
}

function revenueSeries(range: DateRange, current: VenueOverview["current"]): Bucket[] {
  const byHour = new Map(current.byHour.map((h) => [h.hour, h.collectedPaise ?? 0]));
  const byDay = new Map(current.byDay.map((d) => [d.date, d.collectedPaise ?? 0]));
  const firstHour = Math.min(
    FIRST_HOUR,
    ...current.byHour.filter((h) => h.bookings > 0).map((h) => h.hour),
  );
  return bucketsFor(range, firstHour).map((bucket) => ({
    label: bucket.label,
    title: bucket.title,
    value:
      bucket.hour === undefined
        ? bucket.dates.reduce((sum, date) => sum + (byDay.get(date) ?? 0), 0)
        : (byHour.get(bucket.hour) ?? 0),
  }));
}

export function RevenueCard({
  current,
  previous,
  range,
  vs,
}: {
  current: VenueOverview["current"];
  previous: OverviewPeriod;
  range: DateRange;
  vs: string;
}) {
  const money = current.money ?? { collectedPaise: 0, toCollectPaise: 0, refundedPaise: 0 };
  const before = previous.money?.collectedPaise ?? 0;
  return (
    <Widget className="xl:col-span-2">
      <WidgetHeader title="Revenue overview" icon={IndianRupeeIcon} />
      <div className="flex flex-wrap items-end justify-between gap-4 px-(--card-spacing)">
        <div className="flex flex-col gap-1">
          <span className="flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums">
              {inr(money.collectedPaise)}
            </span>
            <Delta value={delta(money.collectedPaise, before)} className="text-xs" />
          </span>
          <span className="text-xs text-muted-foreground">
            collected · vs {inr(before)} {vs}
          </span>
        </div>
        <dl className="flex gap-6 text-sm">
          {[
            { label: "Paid", value: money.collectedPaise, dot: "bg-chart-lead" },
            { label: "To collect", value: money.toCollectPaise, dot: "bg-warning" },
            { label: "Refunded", value: money.refundedPaise, dot: "bg-destructive" },
          ].map((row) => (
            <div key={row.label} className="flex flex-col gap-0.5">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={cn("size-2 rounded-full", row.dot)} />
                {row.label}
              </dt>
              <dd className="font-mono tabular-nums">{inrCompact(row.value)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="h-64 px-(--card-spacing) pb-(--card-spacing)">
        <PillBars
          key={`${range.from}-${range.to}`}
          data={revenueSeries(range, current)}
          highlight={range.days === 1 ? "max" : "last"}
          format={inrCompact}
          className="h-full"
          barSize={range.days > 20 && range.days <= 31 ? 12 : 22}
        />
      </div>
    </Widget>
  );
}

export function UpcomingBookings({
  bookings,
  today,
  onOpen,
}: {
  bookings: DeskBooking[];
  today: string;
  onOpen: (booking: DeskBooking) => void;
}) {
  return (
    <Widget>
      <WidgetHeader
        title="Upcoming bookings"
        icon={CalendarClockIcon}
        action={
          <Link
            href="/bookings?when=upcoming"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            View all
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        }
      />
      {bookings.length === 0 ? (
        <p className="px-(--card-spacing) text-sm text-muted-foreground">
          No upcoming bookings. Online bookings, walk-ins and phone calls show up here.
        </p>
      ) : (
        <ul className="mx-(--card-spacing) divide-y divide-border/60">
          {bookings.map((b) => {
            const [weekday, day] = dayLabel(b.date).replace(",", "").split(" ");
            const isToday = b.date === today;
            return (
              <li key={b.id} className="py-3.5 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => onOpen(b)}
                  className="grid w-full grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-4 rounded-md text-start focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span className="flex h-12 flex-col items-center justify-center rounded-lg bg-muted leading-tight">
                    <span className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                      {isToday ? "Today" : weekday}
                    </span>
                    <span className="font-mono text-sm font-semibold tabular-nums">
                      {isToday ? b.start : day}
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-sm font-medium">
                      {b.player.name ?? "Player"}
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      <span>{b.courtName}</span>
                      <span aria-hidden>·</span>
                      <span className="font-mono tabular-nums">
                        {b.start}–{b.end}
                      </span>
                      <span aria-hidden>·</span>
                      <span>{lengthLabel(b.minutes)}</span>
                    </span>
                  </span>
                  <span className="flex w-20 flex-col items-end gap-1.5">
                    <StatusBadge tone={PAYMENT[b.paymentStatus].tone}>
                      {PAYMENT[b.paymentStatus].label}
                    </StatusBadge>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {inr(b.pricePaise)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Widget>
  );
}

export function VenuePerformance({
  courts,
  now,
  before,
  openMinutes,
}: {
  courts: Court[];
  now: OverviewPeriod;
  before: OverviewPeriod;
  openMinutes: (court: Court) => number;
}) {
  const current = new Map(now.courts.map((c) => [c.courtId, c]));
  const earlier = new Map(before.courts.map((c) => [c.courtId, c]));
  const rows = courts.map((court) => {
    const open = openMinutes(court);
    const minutes = current.get(court.id)?.bookedMinutes ?? 0;
    return {
      court,
      bookings: current.get(court.id)?.bookings ?? 0,
      bookingsBefore: earlier.get(court.id)?.bookings ?? 0,
      revenue: current.get(court.id)?.collectedPaise ?? 0,
      minutes,
      occupancy: open ? Math.min(1, minutes / open) : 0,
    };
  });
  const best = Math.max(1, ...rows.map((r) => r.revenue));
  const totalOpen = courts.reduce((sum, c) => sum + openMinutes(c), 0);
  const totalBooked = rows.reduce((sum, r) => sum + r.minutes, 0);
  return (
    <Widget className="xl:col-span-2">
      <WidgetHeader title="Venue performance" icon={Building2Icon} />
      <div className="overflow-x-auto px-[calc(var(--card-spacing)-0.75rem)]">
        <Table className="[&_td]:px-3 [&_td]:py-3.5 [&_td:first-child]:rounded-s-lg [&_td:last-child]:rounded-e-lg [&_th]:h-9 [&_th]:px-3">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Court</TableHead>
              <TableHead className="w-[16%] text-end">Bookings</TableHead>
              <TableHead className="w-[26%] text-end">Revenue</TableHead>
              <TableHead className="w-[28%] ps-6">Occupancy</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.court.id} className="border-border/60 hover:bg-muted/40">
                <TableCell>
                  <span className="flex items-center gap-2.5 font-medium">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-muted">
                      <LandPlotIcon className="size-4 text-muted-foreground" />
                    </span>
                    {r.court.name}
                  </span>
                </TableCell>
                <TableCell className="text-end">
                  <span className="flex flex-col items-end gap-1">
                    <span className="font-mono tabular-nums">{r.bookings}</span>
                    <Delta value={delta(r.bookings, r.bookingsBefore)} className="text-xs" />
                  </span>
                </TableCell>
                <TableCell className="text-end">
                  <span className="font-mono tabular-nums">{inr(r.revenue)}</span>
                  <span className="ms-auto mt-1.5 block h-1 w-full max-w-40 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full bg-chart-lead"
                      style={{ width: `${(r.revenue / best) * 100}%` }}
                    />
                  </span>
                </TableCell>
                <TableCell className="ps-6">
                  <span className="flex items-center gap-3">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-chart-2"
                        style={{ width: `${r.occupancy * 100}%` }}
                      />
                    </span>
                    <span className="w-10 text-end font-mono text-xs tabular-nums">
                      {formatPercent(r.occupancy, { decimals: 0 })}
                    </span>
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="mx-(--card-spacing) flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-3 text-sm">
        <span className="text-muted-foreground">All courts</span>
        <span className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <span>
            <span className="font-mono tabular-nums">{now.bookings}</span>{" "}
            <span className="text-muted-foreground">bookings</span>
          </span>
          <span>
            <span className="font-mono tabular-nums">{inr(now.money?.collectedPaise ?? 0)}</span>{" "}
            <span className="text-muted-foreground">revenue</span>
          </span>
          <span>
            <span className="font-mono tabular-nums">
              {formatPercent(totalOpen ? totalBooked / totalOpen : 0, {
                decimals: 0,
              })}
            </span>{" "}
            <span className="text-muted-foreground">occupancy</span>
          </span>
        </span>
      </div>
    </Widget>
  );
}

interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  before: unknown;
  after: unknown;
  createdAt: string;
}

interface ActivityItem {
  id: string;
  at: number;
  icon: LucideIcon;
  title: string;
  detail: string;
  booking: DeskBooking | null;
}

function ago(at: number): string {
  const minutes = Math.max(1, Math.round((Date.now() - at) / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

function aboutVenue(entry: AuditEntry, venueId: string, courtIds: Set<string>): boolean {
  const after = (entry.after ?? {}) as Record<string, unknown>;
  const before = (entry.before ?? {}) as Record<string, unknown>;
  switch (entry.action) {
    case "block.create":
      return courtIds.has(String(after.courtId));
    case "block.delete":
      return courtIds.has(String(before.courtId));
    case "court.create":
    case "court.update":
    case "court.schedule.update":
    case "court.prices.update":
      return courtIds.has(entry.entityId);
    case "venue.create":
    case "venue.update":
      return entry.entityId === venueId;
    default:
      return false;
  }
}

function fromAudit(entry: AuditEntry, courtName: (id: string) => string): ActivityItem {
  const after = (entry.after ?? {}) as Record<string, unknown>;
  const before = (entry.before ?? {}) as Record<string, unknown>;
  const base = { id: entry.id, at: Date.parse(entry.createdAt), booking: null };
  const when = (local: unknown) =>
    typeof local === "string" ? `${dayLabel(local.slice(0, 10))}, ${local.slice(11)}` : "";
  switch (entry.action) {
    case "block.create":
      return {
        ...base,
        icon: ShieldOffIcon,
        title: `Blocked ${courtName(String(after.courtId))}`,
        detail: `${REASON_LABEL[after.reason as BlockReason] ?? "Block"} · ${when(after.from)}`,
      };
    case "block.delete":
      return {
        ...base,
        icon: ShieldOffIcon,
        title: `Unblocked ${courtName(String(before.courtId))}`,
        detail: `was ${when(before.from)}`,
      };
    case "court.schedule.update":
      return {
        ...base,
        icon: Clock3Icon,
        title: "Updated hours",
        detail: courtName(entry.entityId),
      };
    case "court.prices.update":
      return { ...base, icon: TagIcon, title: "Updated prices", detail: courtName(entry.entityId) };
    case "court.create":
      return {
        ...base,
        icon: LandPlotIcon,
        title: "Added a court",
        detail: String(after.name ?? ""),
      };
    case "court.update":
      return {
        ...base,
        icon: LandPlotIcon,
        title: "Changed a court",
        detail: String(after.name ?? ""),
      };
    case "venue.create":
      return {
        ...base,
        icon: Building2Icon,
        title: "Created the venue",
        detail: String(after.name ?? ""),
      };
    case "venue.update":
    default:
      return {
        ...base,
        icon: Building2Icon,
        title: "Edited the venue",
        detail: String(after.name ?? ""),
      };
  }
}

function fromBooking(event: OverviewActivity, today: string): ActivityItem {
  const b = event.booking;
  const who = b.player.name ?? "Player";
  const when = `${b.date === today ? "today" : dayLabel(b.date)} ${clock12(b.start)}`;
  const base = { id: `${event.kind}-${b.id}`, at: Date.parse(event.at), booking: b };
  switch (event.kind) {
    case "BOOKED":
      return {
        ...base,
        icon:
          b.source === "PHONE"
            ? PhoneIcon
            : b.source === "WALK_IN"
              ? WalletIcon
              : CalendarCheckIcon,
        title:
          b.source === "PHONE"
            ? "Phone booking"
            : b.source === "WALK_IN"
              ? "Walk-in added"
              : "New booking",
        detail: `${who} · ${b.courtName}, ${when} · ${inr(b.pricePaise)} ${
          b.paymentStatus === "PAID"
            ? "paid"
            : b.paymentStatus === "REFUNDED"
              ? "refunded"
              : "to collect"
        }`,
      };
    case "CHECKED_IN":
      return {
        ...base,
        icon: UserCheckIcon,
        title: "Checked in",
        detail: `${who} · ${b.courtName}, ${clock12(b.start)}${b.checkedInBy ? ` · by ${b.checkedInBy}` : ""}`,
      };
    case "NO_SHOW":
      return {
        ...base,
        icon: UserXIcon,
        title: "No-show",
        detail: `${who} · ${b.courtName}, ${when}`,
      };
    case "CANCELLED":
      return {
        ...base,
        icon: BanIcon,
        title: "Booking cancelled",
        detail: `${who} · ${b.courtName}, ${when}${
          b.paymentStatus === "REFUNDED" ? ` · ${inr(b.pricePaise)} refunded` : ""
        }`,
      };
  }
}

function ActivityRow({ item, last }: { item: ActivityItem; last: boolean }) {
  return (
    <>
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-full border bg-card",
          item.booking ? "text-primary" : "text-muted-foreground",
        )}
      >
        <item.icon className="size-4" />
      </span>
      <span className="flex min-w-0 flex-col gap-1 pt-1">
        <span className="text-sm leading-tight font-medium">{item.title}</span>
        <span className="truncate text-xs text-muted-foreground">{item.detail}</span>
      </span>
      <span className="pt-1 text-xs whitespace-nowrap text-muted-foreground">{ago(item.at)}</span>
      {!last && <span className="absolute top-9 bottom-1 start-4 w-px bg-border" aria-hidden />}
    </>
  );
}

export function RecentActivity({
  organisationId,
  venueId,
  manager,
  courts,
  activity,
  today,
  onOpen,
}: {
  organisationId: string;
  venueId: string;
  manager: boolean;
  courts: Court[];
  activity: OverviewActivity[];
  today: string;
  onOpen: (booking: DeskBooking) => void;
}) {
  const audit = useQuery({
    queryKey: ["audit", organisationId],
    queryFn: () => api<AuditEntry[]>(`/organisations/${organisationId}/audit-log`),
    enabled: manager,
  });
  const courtIds = new Set(courts.map((c) => c.id));
  const courtName = (id: string) => courts.find((c) => c.id === id)?.name ?? "a court";
  const items = [
    ...(audit.data ?? [])
      .filter((entry) => aboutVenue(entry, venueId, courtIds))
      .slice(0, 12)
      .map((entry) => fromAudit(entry, courtName)),
    ...activity.map((event) => fromBooking(event, today)),
  ]
    .sort((a, b) => b.at - a.at)
    .slice(0, 6);
  const row = "relative grid grid-cols-[2rem_minmax(0,1fr)_auto] gap-3 pb-5 last:pb-0";
  return (
    <Widget>
      <WidgetHeader title="Recent activity" icon={HistoryIcon} />
      {items.length === 0 ? (
        <p className="px-(--card-spacing) text-sm text-muted-foreground">
          Nothing yet. New bookings, check-ins and changes to your courts show up here.
        </p>
      ) : (
        <ol className="flex flex-col px-(--card-spacing)">
          {items.map((item, i) => (
            <li key={item.id} className={item.booking ? "relative pb-5 last:pb-0" : row}>
              {item.booking ? (
                <button
                  type="button"
                  onClick={() => onOpen(item.booking!)}
                  className="grid w-full grid-cols-[2rem_minmax(0,1fr)_auto] gap-3 rounded-md text-start focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <ActivityRow item={item} last={i === items.length - 1} />
                </button>
              ) : (
                <ActivityRow item={item} last={i === items.length - 1} />
              )}
            </li>
          ))}
        </ol>
      )}
    </Widget>
  );
}
