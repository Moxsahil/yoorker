import { useQueries } from "@tanstack/react-query";
import {
  ArrowRightIcon,
  BanIcon,
  Building2Icon,
  CalendarCheckIcon,
  CalendarClockIcon,
  CalendarDaysIcon,
  CheckCircle2Icon,
  Clock3Icon,
  IndianRupeeIcon,
  LandPlotIcon,
  PlusIcon,
  TriangleAlertIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";

import { Link } from "@/kit/framework";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/kit/ui-patterns/page-header";
import { StatusBadge } from "@/kit/ui-patterns/status-badge";
import { Widget, WidgetHeader, WidgetValue } from "@/kit/widgets/widget";
import { api, ApiError } from "@/lib/api";
import { useLiveBookings, useOverview } from "@/lib/bookings";
import { delta } from "@/lib/metrics";
import { datesIn } from "@/lib/period";
import { useAccess } from "@/lib/access";
import { useCurrentVenue, useMe, useVenueChoice } from "@/lib/session";
import { cn } from "@/lib/utils";
import {
  dayLabel,
  inr,
  inrCompact,
  todayAt,
  type Court,
  type CourtGrid,
  type CourtPrices,
  type CourtSchedule,
  type DeskBooking,
  type GridCell,
  type Venue,
} from "@/lib/yoorker";

import { BookingDetails } from "./booking-details";
import { SOURCE } from "./booking-labels";
import { ConnectionBadge, LiveBadge, NoVenue } from "./common";
import { NewBookingDialog } from "./new-booking";
import {
  clock12,
  RecentActivity,
  RevenueCard,
  StatCards,
  UpcomingBookings,
  VenuePerformance,
  type Stat,
} from "./overview-cards";
import { PeriodFilter, usePeriod } from "./period-filter";
import { OverviewSkeleton } from "./page-skeletons";

function useGreeting() {
  return useSyncExternalStore(
    () => () => {},
    () => {
      const hour = Number(
        new Intl.DateTimeFormat("en-GB", {
          hour: "numeric",
          hour12: false,
          timeZone: "Asia/Kolkata",
        }).format(new Date()),
      );
      return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    },
    () => "Welcome back",
  );
}

const CELL_TONE: Record<GridCell["status"], string> = {
  FREE: "bg-chart-lead/70",
  HELD: "bg-warning",
  BOOKED: "bg-chart-2",
  BLOCKED:
    "bg-[repeating-linear-gradient(135deg,var(--destructive)_0_4px,transparent_4px_8px)] bg-destructive/20",
  PAST: "bg-muted",
};

export function TodayStrip({ cells }: { cells: GridCell[] }) {
  if (cells.length === 0)
    return <p className="text-xs text-muted-foreground">Closed today, or no opening hours set.</p>;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex h-7 gap-px overflow-hidden rounded-md">
        {cells.map((cell) => (
          <span
            key={cell.startsAt}
            className={cn("min-w-0 flex-1", CELL_TONE[cell.status])}
            title={`${cell.start} · ${cell.status === "BLOCKED" ? `Blocked (${cell.blockReason?.toLowerCase().replace("_", " ")})` : cell.status.toLowerCase()}`}
          />
        ))}
      </div>
      <div className="flex justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
        <span>{cells[0]!.start}</span>
        <span>{cells[Math.floor(cells.length / 2)]!.start}</span>
        <span>{cells.at(-1)!.start}</span>
      </div>
    </div>
  );
}

function VenuePicker({
  venues,
  value,
  onChange,
}: {
  venues: Venue[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <Select
      items={Object.fromEntries(venues.map((v) => [v.id, v.name]))}
      value={value}
      onValueChange={(id) => id && onChange(id)}
    >
      <SelectTrigger aria-label="Venue" className="max-w-60">
        <Building2Icon className="text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {venues.map((v) => (
          <SelectItem key={v.id} value={v.id}>
            {v.name}
            {v.locality && <span className="text-muted-foreground">· {v.locality}</span>}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function OverviewPage() {
  const greeting = useGreeting();
  const me = useMe();
  const { venue, venues, courts, role, loading } = useCurrentVenue();
  const choose = useVenueChoice((state) => state.choose);
  const today = todayAt(venue?.timezone);
  const period = usePeriod(today);
  const manager = role === "OWNER" || role === "MANAGER";
  const { can } = useAccess();
  const overview = useOverview(venue?.id, period.range.from, period.range.to);
  const connected = useLiveBookings(venue?.id);
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<DeskBooking | null>(null);

  const grids = useQueries({
    queries: courts.map((court) => ({
      queryKey: ["grid", court.id, today, 1],
      queryFn: () => api<CourtGrid>(`/courts/${court.id}/grid?from=${today}&days=1`),
    })),
  });
  const schedules = useQueries({
    queries: courts.map((court) => ({
      queryKey: ["schedule", court.id],
      queryFn: () => api<CourtSchedule>(`/courts/${court.id}/schedule`),
    })),
  });
  const prices = useQueries({
    queries: courts.map((court) => ({
      queryKey: ["prices", court.id],
      queryFn: () => api<CourtPrices>(`/courts/${court.id}/prices`),
      enabled: manager,
    })),
  });

  const openByCourt = useMemo(
    () =>
      schedules.map((query) => {
        const minutes = Array(8).fill(0) as number[];
        for (const day of query.data?.days ?? []) {
          for (const w of day.windows) {
            const [oh, om] = w.opens.split(":").map(Number);
            const [ch, cm] = w.closes.split(":").map(Number);
            let length = ch! * 60 + cm! - (oh! * 60 + om!);
            if (length <= 0) length += 1440;
            minutes[day.weekday]! += length;
          }
        }
        return minutes;
      }),
    [schedules],
  );
  const weekdayOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay() || 7;
  const datesSoFar = datesIn(period.range).filter((d) => d <= today);
  const courtOpenMinutes = (court: Court) => {
    const minutes = openByCourt[courts.indexOf(court)];
    return datesSoFar.reduce((sum, d) => sum + (minutes?.[weekdayOf(d)] ?? 17 * 60), 0);
  };

  if (loading) return <OverviewSkeleton />;
  if (!venue) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title={`${greeting}${me.data?.user.name ? `, ${me.data.user.name.split(" ")[0]}` : ""}`}
          description="Let's set up your venue."
        />
        <NoVenue />
      </div>
    );
  }
  if (overview.isPending) return <OverviewSkeleton />;

  const o = overview.data;
  const failure = overview.error;
  const forbidden = failure instanceof ApiError && failure.status === 403;
  const money = Boolean(o?.current.money);
  const unpaidToday = o?.today.unpaid ?? [];
  const shown = open
    ? ([
        ...(o?.upcoming.next ?? []),
        ...unpaidToday,
        ...(o?.activity.map((e) => e.booking) ?? []),
      ].find((b) => b.id === open.id) ?? open)
    : null;

  const liveCells = grids.flatMap((g) => g.data?.days[0]?.cells ?? []);
  const step = grids[0]?.data?.startStepMinutes ?? 30;
  const hoursOf = (cells: GridCell[], status: GridCell["status"]) =>
    Math.round((cells.filter((c) => c.status === status).length * step) / 60);

  const setup = courts.flatMap((court, i) => {
    const s = schedules[i]?.data;
    const p = prices[i]?.data;
    const issues: { court: string; text: string; href: string }[] = [];
    if (s && s.days.every((d) => d.windows.length === 0))
      issues.push({
        court: court.name,
        text: "No opening hours: players can't book it",
        href: `/availability?court=${court.id}`,
      });
    if (s && s.durations.length === 0)
      issues.push({
        court: court.name,
        text: "No booking lengths set",
        href: `/availability?court=${court.id}`,
      });
    if (manager && p && p.basePricePerHourPaise === null && p.rules.length === 0)
      issues.push({
        court: court.name,
        text: "No prices: slots show without a price",
        href: `/availability?court=${court.id}`,
      });
    if (!court.isActive)
      issues.push({
        court: court.name,
        text: "Turned off: hidden from players",
        href: "/venues",
      });
    return issues;
  });

  const vs =
    period.range.days > 1
      ? `the ${period.range.days} days before`
      : period.range.to === today
        ? "yesterday"
        : "the day before";
  const stats: Stat[] = o
    ? [
        {
          label: "Total bookings",
          value: String(o.current.bookings),
          icon: CalendarCheckIcon,
          delta: delta(o.current.bookings, o.previous.bookings),
          caption: `vs ${o.previous.bookings} ${vs}`,
        },
        {
          label: "Today",
          value: String(o.today.bookings),
          icon: CalendarDaysIcon,
          delta: null,
          caption: `${o.today.checkedIn} checked in · ${o.today.toCome} still to come`,
        },
        ...(o.current.money
          ? [
              {
                label: "Revenue",
                value: inrCompact(o.current.money.collectedPaise),
                icon: IndianRupeeIcon,
                delta: delta(o.current.money.collectedPaise, o.previous.money?.collectedPaise ?? 0),
                caption: `${inr(o.current.money.toCollectPaise)} still to collect`,
              },
            ]
          : []),
        {
          label: "Upcoming",
          value: String(o.upcoming.nextSevenDays),
          icon: CalendarClockIcon,
          delta: null,
          caption: `next 7 days · ${o.upcoming.notPaid} not paid yet`,
        },
        {
          label: "Cancelled",
          value: String(o.current.cancelled),
          icon: BanIcon,
          delta: delta(o.current.cancelled, o.previous.cancelled),
          invert: true,
          caption: `${o.current.noShows} ${o.current.noShows === 1 ? "no-show" : "no-shows"} · vs ${o.previous.cancelled} cancelled`,
        },
        {
          label: "Customers",
          value: String(o.current.customers),
          icon: UsersIcon,
          delta: delta(o.current.customers, o.previous.customers),
          caption: `${o.current.newCustomers} new · first booking here`,
        },
      ]
    : [];

  const upcoming = o && (
    <UpcomingBookings bookings={o.upcoming.next} today={today} onOpen={setOpen} />
  );
  const recent = o && (
    <RecentActivity
      organisationId={venue.organisationId}
      venueId={venue.id}
      manager={manager}
      courts={courts}
      activity={o.activity}
      today={today}
      onOpen={setOpen}
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        className="sm:flex-col sm:items-start lg:flex-row lg:items-end"
        title={`${greeting}${me.data?.user.name ? `, ${me.data.user.name.split(" ")[0]}` : ""}`}
        meta={o && <ConnectionBadge connected={connected} />}
        description={
          <>
            {dayLabel(today)} · {venue.name}, {venue.locality ? `${venue.locality}, ` : ""}
            {venue.city.name} · <span className="font-mono tabular-nums">{courts.length}</span>{" "}
            courts
          </>
        }
        actions={
          <>
            {can("availability") && (
              <Link href="/availability" className={buttonVariants({ variant: "outline" })}>
                <Clock3Icon data-icon="inline-start" />
                Block a court
              </Link>
            )}
            {can("bookings") && (
              <Button onClick={() => setCreating(true)}>
                <PlusIcon data-icon="inline-start" />
                New booking
              </Button>
            )}
          </>
        }
      />

      <PeriodFilter today={today} state={period}>
        {venues.length > 1 && <VenuePicker venues={venues} value={venue.id} onChange={choose} />}
      </PeriodFilter>

      {!o ? (
        <Widget>
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {forbidden ? "You don’t have access to bookings" : "Couldn’t load the overview"}
              </EmptyTitle>
              <EmptyDescription>
                {forbidden
                  ? "Ask the venue owner to turn on Bookings or Check-in for you in Staff."
                  : failure?.message}
              </EmptyDescription>
            </EmptyHeader>
            {!forbidden && (
              <Button variant="outline" onClick={() => void overview.refetch()}>
                Try again
              </Button>
            )}
          </Empty>
        </Widget>
      ) : (
        <>
          <StatCards stats={stats} />
          {money ? (
            <>
              <div className="grid gap-4 xl:grid-cols-3">
                <RevenueCard
                  current={o.current}
                  previous={o.previous}
                  range={period.range}
                  vs={vs}
                />
                {upcoming}
              </div>
              <div className="grid gap-4 xl:grid-cols-3">
                <VenuePerformance
                  courts={courts}
                  now={o.current}
                  before={o.previous}
                  openMinutes={courtOpenMinutes}
                />
                {recent}
              </div>
            </>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {upcoming}
              {recent}
            </div>
          )}
        </>
      )}

      <div className="flex items-center gap-2 pt-2">
        <h2 className="text-base font-semibold">Right now</h2>
        <span className="text-sm text-muted-foreground">
          · {dayLabel(today)}, always today whatever period you pick
        </span>
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Widget className="xl:col-span-2">
          <WidgetHeader
            title={
              <span className="flex items-center gap-2">
                Today&apos;s courts
                <LiveBadge />
              </span>
            }
            icon={LandPlotIcon}
            action={
              <Link
                href="/availability"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Open grid
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            }
          />
          <WidgetValue
            value={`${hoursOf(liveCells, "FREE")} h free`}
            delta={null}
            caption={`${hoursOf(liveCells, "BLOCKED")} h blocked · ${hoursOf(liveCells, "PAST")} h already gone`}
          />
          <div className="flex flex-col gap-5 px-(--card-spacing) pb-(--card-spacing)">
            {courts.map((court, i) => (
              <div key={court.id} className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{court.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {court.sports.map((s) => s[0] + s.slice(1).toLowerCase()).join(" · ")}
                  </span>
                </div>
                {grids[i]?.data ? (
                  <TodayStrip cells={grids[i]!.data!.days[0]?.cells ?? []} />
                ) : (
                  <Skeleton className="h-7" />
                )}
              </div>
            ))}
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-chart-lead/70" />
                Free
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-destructive/40" />
                Blocked
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-muted" />
                Past
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-chart-2" />
                Booked
              </span>
            </div>
          </div>
        </Widget>

        <Widget>
          <WidgetHeader
            title={
              <span className="flex items-center gap-2">
                Needs attention
                <StatusBadge tone={setup.length + unpaidToday.length ? "danger" : "success"}>
                  {setup.length + unpaidToday.length} open
                </StatusBadge>
              </span>
            }
          />
          {setup.length + unpaidToday.length === 0 ? (
            <p className="flex items-center gap-2 px-(--card-spacing) text-sm text-muted-foreground">
              <CheckCircle2Icon className="size-4 text-success" /> Nothing needs you right now.
            </p>
          ) : (
            <ul className="mx-(--card-spacing) divide-y divide-border/60">
              {setup.map((item) => (
                <li
                  key={item.court + item.text}
                  className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-warning/10">
                    <TriangleAlertIcon className="size-4 text-warning" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-sm font-medium">{item.court}</span>
                    <span className="truncate text-xs text-muted-foreground">{item.text}</span>
                  </div>
                  <Link
                    href={item.href}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    Fix
                  </Link>
                </li>
              ))}
              {unpaidToday.slice(0, 4).map((b) => (
                <li key={b.id} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <WalletIcon className="size-4 text-muted-foreground" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-sm font-medium">
                      {b.player.name ?? "Player"}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {SOURCE[b.source]} · {b.courtName}, {clock12(b.start)} ·{" "}
                      <span className="text-foreground">{inr(b.pricePaise)}</span> not paid
                    </span>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setOpen(b)}>
                    Open
                  </Button>
                </li>
              ))}
              {unpaidToday.length > 4 && (
                <li className="py-3.5 last:pb-0">
                  <Link
                    href="/bookings?payment=NOT_PAID"
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    See {unpaidToday.length - 4} more not paid today
                  </Link>
                </li>
              )}
            </ul>
          )}
        </Widget>
      </div>

      <NewBookingDialog
        key={venue.id}
        open={creating}
        onOpenChange={setCreating}
        venueId={venue.id}
        courts={courts}
        today={today}
        prefill={null}
      />
      <BookingDetails
        booking={shown}
        venueId={venue.id}
        timezone={venue.timezone}
        today={today}
        onClose={() => setOpen(null)}
        onChanged={setOpen}
      />
    </div>
  );
}
