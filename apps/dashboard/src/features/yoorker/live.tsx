import {
  BanIcon,
  CircleCheckIcon,
  ClockIcon,
  HourglassIcon,
  MoonIcon,
  PlayIcon,
  PlusIcon,
  PowerOffIcon,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Link } from "@/kit/framework";
import { PageHeader } from "@/kit/ui-patterns/page-header";
import { StatusBadge, type Tone } from "@/kit/ui-patterns/status-badge";
import { Widget } from "@/kit/widgets/widget";
import { useAccess } from "@/lib/access";
import { useLiveBoard, useLiveBookings } from "@/lib/bookings";
import { useCurrentVenue } from "@/lib/session";
import { cn } from "@/lib/utils";
import {
  REASON_LABEL,
  inr,
  lengthLabel,
  todayAt,
  type DeskBooking,
  type LiveCourt,
  type LiveSegment,
  type LiveState,
  type UnavailableReason,
} from "@/lib/yoorker";

import { ArrivalsWidget } from "./arrivals";
import { BookingDetails } from "./booking-details";
import { PAYMENT, SOURCE } from "./booking-labels";
import { ConnectionBadge, NoVenue } from "./common";
import { gateState, timeIn, useNow, useRunGate } from "./gate-actions";
import { NewBookingDialog, type BookingPrefill } from "./new-booking";
import { LiveSkeleton } from "./page-skeletons";

interface Look {
  label: string;
  tone: Tone;
  icon: LucideIcon;
}

const STATE: Record<Exclude<LiveState, "UNAVAILABLE">, Look> = {
  IN_PLAY: { label: "In play", tone: "info", icon: PlayIcon },
  BEING_BOOKED: { label: "Being booked", tone: "warning", icon: HourglassIcon },
  FREE: { label: "Free", tone: "success", icon: CircleCheckIcon },
};

const UNAVAILABLE: Record<UnavailableReason, Look> = {
  BLOCKED: { label: "Unavailable", tone: "danger", icon: BanIcon },
  CLOSED: { label: "Unavailable", tone: "muted", icon: MoonIcon },
  TURNED_OFF: { label: "Unavailable", tone: "muted", icon: PowerOffIcon },
};

const SEGMENT: Record<LiveSegment["kind"], { label: string; className: string }> = {
  FREE: { label: "Free", className: "bg-success/45" },
  BOOKED: { label: "Booked", className: "bg-info/70" },
  HELD: { label: "Being booked", className: "bg-warning/70" },
  BLOCKED: { label: "Blocked", className: "bg-destructive/60" },
};

const lookOf = (court: LiveCourt) =>
  court.state === "UNAVAILABLE" ? UNAVAILABLE[court.unavailable ?? "CLOSED"] : STATE[court.state];

const minutesBetween = (from: number, to: number) => Math.max(1, Math.ceil((to - from) / 60_000));

const dateIn = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(iso));

function DayStrip({ day, now, timezone }: { day: LiveSegment[]; now: number; timezone: string }) {
  if (day.length === 0) {
    return <p className="text-xs text-muted-foreground">No opening hours today.</p>;
  }
  const time = (ms: number) => timeIn(new Date(ms).toISOString(), timezone);
  const first = Date.parse(day[0]!.startsAt);
  const last = Date.parse(day.at(-1)!.endsAt);
  const pieces: { from: number; to: number; kind: LiveSegment["kind"] | null }[] = [];
  let cursor = first;
  for (const segment of day) {
    const from = Date.parse(segment.startsAt);
    const to = Date.parse(segment.endsAt);
    if (from > cursor) pieces.push({ from: cursor, to: from, kind: null });
    if (from < now && now < to) {
      pieces.push({ from, to: now, kind: segment.kind }, { from: now, to, kind: segment.kind });
    } else {
      pieces.push({ from, to, kind: segment.kind });
    }
    cursor = to;
  }
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <div className="flex h-3 gap-px overflow-hidden rounded-full">
          {pieces.map((p) => (
            <span
              key={p.from}
              title={p.kind ? `${time(p.from)}–${time(p.to)} · ${SEGMENT[p.kind].label}` : "Closed"}
              style={{ flexGrow: (p.to - p.from) / 60_000 }}
              className={cn(
                "min-w-0 basis-0",
                p.kind ? SEGMENT[p.kind].className : "bg-transparent",
                p.to <= now && "opacity-35",
              )}
            />
          ))}
        </div>
        {now > first && now < last && (
          <span
            className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-foreground"
            style={{ left: `${((now - first) / (last - first)) * 100}%` }}
            aria-hidden
          />
        )}
      </div>
      <div className="flex justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
        <span>{time(first)}</span>
        <span>{time(last)}</span>
      </div>
    </div>
  );
}

function CourtCard({
  court,
  date,
  timezone,
  now,
  canBook,
  pending,
  checkingIn,
  onOpen,
  onCheckIn,
  onWalkIn,
}: {
  court: LiveCourt;
  date: string;
  timezone: string;
  now: number;
  canBook: boolean;
  pending: boolean;
  checkingIn: string | null;
  onOpen: (b: DeskBooking) => void;
  onCheckIn: (b: DeskBooking) => void;
  onWalkIn: (court: LiveCourt) => void;
}) {
  const look = lookOf(court);
  const Icon = look.icon;
  const time = (iso: string) => timeIn(iso, timezone);
  const b = court.booking;
  const start = b ? Date.parse(b.startsAt) : 0;
  const end = b ? Date.parse(b.endsAt) : 0;
  const late = b && gateState(b, now) === "late" ? Math.floor((now - start) / 60_000) : 0;

  return (
    <Widget className="h-full">
      <div className="flex items-center justify-between gap-3 px-(--card-spacing)">
        <span className="truncate text-base font-semibold">{court.name}</span>
        <StatusBadge tone={look.tone}>{look.label}</StatusBadge>
      </div>

      <div className="mx-(--card-spacing) flex min-h-36 flex-col gap-3 rounded-xl bg-muted/50 p-4">
        <span className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          <Icon className="size-3.5" aria-hidden />
          Now
        </span>
        {court.state === "IN_PLAY" && b ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => onOpen(b)}
                className="flex min-w-0 flex-col rounded-md text-start focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span className="truncate font-medium hover:underline">
                  {b.player.name ?? "Player"}
                </span>
                <span className="font-mono text-sm text-muted-foreground tabular-nums">
                  {time(b.startsAt)}–{time(b.endsAt)} · {lengthLabel(b.minutes)}
                </span>
              </button>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <span className="font-mono text-sm tabular-nums">{inr(b.pricePaise)}</span>
                <StatusBadge tone={PAYMENT[b.paymentStatus].tone}>
                  {PAYMENT[b.paymentStatus].label}
                </StatusBadge>
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="h-1.5 overflow-hidden rounded-full bg-background/60">
                <span
                  className="block h-full rounded-full bg-info"
                  style={{
                    width: `${Math.min(1, Math.max(0, (now - start) / (end - start))) * 100}%`,
                  }}
                />
              </div>
              <span className="text-xs text-muted-foreground">
                {lengthLabel(minutesBetween(now, end))} left
              </span>
            </div>
            {b.checkedInAt ? (
              <span className="mt-auto flex items-center gap-1.5 text-sm text-success">
                <CircleCheckIcon className="size-4" aria-hidden />
                Checked in at {time(b.checkedInAt)}
              </span>
            ) : (
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                <span
                  className={cn("text-sm", late > 0 ? "text-destructive" : "text-muted-foreground")}
                >
                  {late > 0 ? `Not checked in · ${late} min late` : "Not checked in yet"}
                </span>
                <Button
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    b.paymentStatus === "NOT_PAID" && b.source !== "ONLINE"
                      ? onOpen(b)
                      : onCheckIn(b)
                  }
                >
                  {checkingIn === b.id && <Spinner data-icon="inline-start" />}
                  Check in
                </Button>
              </div>
            )}
          </>
        ) : court.state === "BEING_BOOKED" && b ? (
          <>
            <span className="text-lg font-semibold">{b.player.name ?? "A player"} is paying</span>
            <span className="text-sm text-muted-foreground">
              For {time(b.startsAt)}–{time(b.endsAt)}. If the payment doesn&apos;t go through,
              it&apos;s free again at{" "}
              <span className="font-mono text-foreground tabular-nums">
                {time(court.until ?? b.endsAt)}
              </span>
              .
            </span>
          </>
        ) : court.state === "FREE" ? (
          <>
            <span className="text-lg font-semibold">
              {court.until ? (
                <>
                  Free until <span className="font-mono tabular-nums">{time(court.until)}</span>
                </>
              ) : (
                "Free for the rest of the day"
              )}
            </span>
            <span className="text-sm text-muted-foreground">
              {court.until
                ? `${lengthLabel(minutesBetween(now, Date.parse(court.until)))} open. `
                : ""}
              A walk-in can take it now.
            </span>
            {canBook && (
              <Button
                size="sm"
                variant="outline"
                className="mt-auto self-start"
                onClick={() => onWalkIn(court)}
              >
                <PlusIcon data-icon="inline-start" />
                Book a walk-in
              </Button>
            )}
          </>
        ) : court.unavailable === "BLOCKED" && court.block ? (
          <>
            <span className="text-lg font-semibold">{REASON_LABEL[court.block.reason]}</span>
            {court.block.note && <span className="text-sm">{court.block.note}</span>}
            <span className="text-sm text-muted-foreground">
              {court.until && (
                <>
                  Blocked until{" "}
                  <span className="font-mono text-foreground tabular-nums">
                    {time(court.until)}
                  </span>
                  .{" "}
                </>
              )}
              Players can&apos;t book it.
            </span>
          </>
        ) : court.unavailable === "TURNED_OFF" ? (
          <>
            <span className="text-lg font-semibold">Turned off</span>
            <span className="text-sm text-muted-foreground">
              Hidden from players. Turn it on again in{" "}
              <Link href="/venues" className="text-foreground underline-offset-4 hover:underline">
                Venues &amp; Courts
              </Link>
              .
            </span>
          </>
        ) : (
          <>
            <span className="text-lg font-semibold">Closed</span>
            <span className="text-sm text-muted-foreground">
              {court.until ? (
                <>
                  Opens {dateIn(court.until, timezone) === date ? "at" : "tomorrow at"}{" "}
                  <span className="font-mono text-foreground tabular-nums">
                    {time(court.until)}
                  </span>
                  .
                </>
              ) : (
                "No opening hours today or tomorrow."
              )}
            </span>
          </>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 px-(--card-spacing)">
        <span className="flex items-center justify-between text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Up next
          {court.state !== "FREE" && court.nextFreeAt && (
            <span className="font-normal tracking-normal normal-case">
              Next free {dateIn(court.nextFreeAt, timezone) === date ? "" : "tomorrow "}
              <span className="font-mono text-foreground tabular-nums">
                {time(court.nextFreeAt)}
              </span>
            </span>
          )}
        </span>
        {court.upNext.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">Nothing else booked today.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {court.upNext.map((next) => (
              <li key={next.id}>
                <button
                  type="button"
                  onClick={() => onOpen(next)}
                  className="grid w-full grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-md py-2 text-start focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span className="font-mono text-sm tabular-nums">{time(next.startsAt)}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm">
                      {next.player.name ?? (next.status === "HELD" ? "A player" : "Player")}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {lengthLabel(next.minutes)} · {SOURCE[next.source]}
                    </span>
                  </span>
                  {next.status === "HELD" ? (
                    <StatusBadge tone="warning">Being booked</StatusBadge>
                  ) : (
                    <StatusBadge tone={PAYMENT[next.paymentStatus].tone}>
                      {PAYMENT[next.paymentStatus].label}
                    </StatusBadge>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {court.isActive && (
        <div className="mt-auto px-(--card-spacing)">
          <DayStrip day={court.day} now={now} timezone={timezone} />
        </div>
      )}
    </Widget>
  );
}

export function LivePage() {
  const { venue, courts, loading } = useCurrentVenue();
  const { has } = useAccess();
  const connected = useLiveBookings(venue?.id);
  const board = useLiveBoard(venue?.id);
  const now = useNow(15_000);
  const { run, pending, variables } = useRunGate(venue?.id);
  const [open, setOpen] = useState<DeskBooking | null>(null);
  const [walkIn, setWalkIn] = useState<BookingPrefill | null>(null);

  const data = board.data;
  const { refetch } = board;
  const nextChange = Math.min(
    Infinity,
    ...(data?.courts.flatMap((c) => (c.until ? [Date.parse(c.until)] : [])) ?? []),
  );
  useEffect(() => {
    if (now >= nextChange) void refetch();
  }, [now, nextChange, refetch]);

  if (loading) return <LiveSkeleton />;
  if (!venue) return <NoVenue />;

  const timezone = data?.timezone ?? venue.timezone;
  const today = data?.date ?? todayAt(venue.timezone);
  const time = (iso: string) => timeIn(iso, timezone);
  const shown = data?.courts.flatMap((c) => (c.booking ? [c.booking, ...c.upNext] : c.upNext));
  const fresh = open ? (shown?.find((b) => b.id === open.id) ?? open) : null;
  const count = (state: LiveState) => data?.courts.filter((c) => c.state === state).length ?? 0;
  const nextStart = data?.courts
    .flatMap((c) => c.upNext.filter((b) => b.status === "CONFIRMED"))
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0];

  const summary = [
    { label: "In play", value: count("IN_PLAY"), dot: "bg-info" },
    { label: "Free", value: count("FREE"), dot: "bg-success" },
    { label: "Being booked", value: count("BEING_BOOKED"), dot: "bg-warning" },
    { label: "Unavailable", value: count("UNAVAILABLE"), dot: "bg-muted-foreground/50" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Live board"
        description="What every court is doing right now. Changes show up as they happen."
        meta={<ConnectionBadge connected={connected} />}
      />

      <Widget className="py-4">
        <div className="flex flex-wrap items-center gap-x-10 gap-y-4 px-(--card-spacing)">
          <span className="flex items-center gap-2.5">
            <ClockIcon className="size-5 text-muted-foreground" aria-hidden />
            <span className="font-mono text-2xl font-semibold tabular-nums">
              {time(new Date(now).toISOString())}
            </span>
          </span>
          {summary.map((s) => (
            <span key={s.label} className="flex items-center gap-2.5">
              <span className={cn("size-2.5 rounded-full", s.dot)} aria-hidden />
              <span className="font-mono text-xl font-semibold tabular-nums">
                {data ? s.value : "–"}
              </span>
              <span className="text-sm text-muted-foreground">{s.label}</span>
            </span>
          ))}
          <span className="text-sm text-muted-foreground sm:ms-auto">
            {nextStart ? (
              <>
                Next start{" "}
                <span className="font-mono text-foreground tabular-nums">
                  {time(nextStart.startsAt)}
                </span>{" "}
                · {nextStart.player.name ?? "Player"}, {nextStart.courtName}
              </>
            ) : data ? (
              "No more bookings today"
            ) : null}
          </span>
        </div>
      </Widget>

      <ArrivalsWidget venueId={venue.id} />

      {board.isError ? (
        <Widget className="py-6">
          <p className="px-(--card-spacing) text-sm text-muted-foreground">
            {(board.error as Error).message}
          </p>
        </Widget>
      ) : !data ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(courts.length > 0 ? courts.map((c) => c.id) : ["a", "b", "c"]).map((key) => (
            <Skeleton key={key} className="h-80 rounded-2xl" />
          ))}
        </div>
      ) : data.courts.length === 0 ? (
        <Widget className="py-6">
          <p className="px-(--card-spacing) text-center text-sm text-muted-foreground">
            No courts yet. Add them in{" "}
            <Link href="/venues" className="text-foreground underline-offset-4 hover:underline">
              Venues &amp; Courts
            </Link>
            .
          </p>
        </Widget>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.courts.map((court) => (
            <CourtCard
              key={court.id}
              court={court}
              date={today}
              timezone={timezone}
              now={now}
              canBook={has("bookings")}
              pending={pending}
              checkingIn={
                pending && variables?.action.kind === "check-in" ? variables.bookingId : null
              }
              onOpen={setOpen}
              onCheckIn={(b) => void run(b, { kind: "check-in", paymentMode: null })}
              onWalkIn={(c) => setWalkIn({ courtId: c.id, at: null })}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {(Object.keys(SEGMENT) as LiveSegment["kind"][]).map((kind) => (
          <span key={kind} className="flex items-center gap-1.5">
            <span className={cn("h-2 w-4 rounded-full", SEGMENT[kind].className)} aria-hidden />
            {SEGMENT[kind].label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-0.5 rounded-full bg-foreground" aria-hidden /> Now
        </span>
      </div>

      <BookingDetails
        booking={fresh}
        venueId={venue.id}
        timezone={timezone}
        today={today}
        onClose={() => setOpen(null)}
        onChanged={setOpen}
      />
      <NewBookingDialog
        key={walkIn?.courtId ?? "none"}
        open={walkIn !== null}
        onOpenChange={(next) => !next && setWalkIn(null)}
        venueId={venue.id}
        courts={courts}
        today={today}
        prefill={walkIn}
      />
    </div>
  );
}
