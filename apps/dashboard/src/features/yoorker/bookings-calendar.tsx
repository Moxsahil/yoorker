import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area";
import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon, CircleCheckIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { ScrollBar } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import { Segmented } from "@/kit/ui-patterns/segmented";
import { Widget, WidgetHeader } from "@/kit/widgets/widget";
import { addDays } from "@/lib/period";
import { cn } from "@/lib/utils";
import {
  REASON_LABEL,
  lengthLabel,
  type BookingCalendar,
  type BookingStatus,
  type DeskBlock,
  type DeskBooking,
} from "@/lib/yoorker";

import { BOOKING, bookingBadge } from "./booking-labels";

export type CalendarMode = "week" | "day";

const START_HOUR = 5;
const END_HOUR = 26;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

const BLOCK: Record<BookingStatus, string> = {
  HELD: "border-dashed border-warning/70 bg-[color-mix(in_oklch,var(--color-warning)_10%,var(--color-card))] hover:bg-[color-mix(in_oklch,var(--color-warning)_18%,var(--color-card))]",
  CONFIRMED:
    "border-primary/45 bg-[color-mix(in_oklch,var(--color-primary)_15%,var(--color-card))] hover:bg-[color-mix(in_oklch,var(--color-primary)_25%,var(--color-card))]",
  COMPLETED:
    "border-success/45 bg-[color-mix(in_oklch,var(--color-success)_12%,var(--color-card))] hover:bg-[color-mix(in_oklch,var(--color-success)_20%,var(--color-card))]",
  CANCELLED: "border-dashed border-muted-foreground/40 bg-muted text-muted-foreground line-through",
  NO_SHOW:
    "border-destructive/45 bg-[color-mix(in_oklch,var(--color-destructive)_12%,var(--color-card))] hover:bg-[color-mix(in_oklch,var(--color-destructive)_20%,var(--color-card))]",
};

const HATCH =
  "bg-[repeating-linear-gradient(135deg,var(--color-muted)_0_6px,transparent_6px_12px)] border-border";

/** Minutes since 1970-01-01 00:00 on the venue's wall clock, so overnight times just add up. */
const wallMinutes = (date: string, time = "00:00") =>
  Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) / 60_000 +
  Number(time.slice(0, 2)) * 60 +
  Number(time.slice(3, 5));

const hourLabel = (hour: number) => {
  const h = hour % 24;
  return `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
};

const clock12 = (time: string) => {
  const h = Number(time.slice(0, 2));
  return `${h % 12 || 12}:${time.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
};

const shortName = (court: string) =>
  court
    .split(/\s+/)
    .map((word) => (/^\d+$/.test(word) ? word : word[0]!.toUpperCase()))
    .join("");

export const mondayOf = (date: string) =>
  addDays(date, -((new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7));

const fmt = (date: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-IN", { ...opts, timeZone: "UTC" });

function readWallNow(timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return wallMinutes(
    `${get("year")}-${get("month")}-${get("day")}`,
    `${get("hour")}:${get("minute")}`,
  );
}

function useWallNow(timeZone: string) {
  const [now, setNow] = useState(() => readWallNow(timeZone));
  useEffect(() => {
    const id = setInterval(() => setNow(readWallNow(timeZone)), 30_000);
    return () => clearInterval(id);
  }, [timeZone]);
  return now;
}

interface Placed {
  top: number;
  height: number;
  clippedTop: boolean;
}

function place(day: string, start: number, end: number, hourPx: number): Placed | null {
  const windowStart = wallMinutes(day) + START_HOUR * 60;
  const windowEnd = wallMinutes(day) + END_HOUR * 60;
  const from = Math.max(start, windowStart);
  const to = Math.min(end, windowEnd);
  if (to <= from) return null;
  return {
    top: ((from - windowStart) / 60) * hourPx,
    height: ((to - from) / 60) * hourPx,
    clippedTop: start < windowStart,
  };
}

function BookingBlock({
  booking,
  spot,
  lane,
  lanes,
  compact,
  onOpen,
}: {
  booking: DeskBooking;
  spot: Placed;
  lane: number;
  lanes: number;
  compact: boolean;
  onOpen: (booking: DeskBooking) => void;
}) {
  const name = booking.player.name ?? "Player";
  const unpaid = booking.paymentStatus === "NOT_PAID" && booking.status !== "HELD";
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpen(booking);
      }}
      aria-label={`${name}, ${booking.courtName}, ${clock12(booking.start)} to ${clock12(booking.end)}, ${bookingBadge(booking).label}`}
      className={cn(
        "absolute z-[1] flex flex-col overflow-hidden rounded-md border px-1.5 py-1 text-start text-xs leading-tight transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        BLOCK[booking.status],
      )}
      style={{
        top: spot.top + 1,
        height: Math.max(spot.height - 2, 18),
        left: `calc(${(lane / lanes) * 100}% + 2px)`,
        width: `calc(${100 / lanes}% - 4px)`,
      }}
    >
      {unpaid && (
        <span className="absolute end-1 top-1 size-1.5 rounded-full bg-warning" aria-hidden />
      )}
      <span className="truncate pe-2 font-mono text-[10px] text-muted-foreground tabular-nums">
        {spot.clippedTop ? "↑ " : ""}
        {compact ? clock12(booking.start).split(" ")[0] : clock12(booking.start)}
      </span>
      <span className="flex min-w-0 items-center gap-1 font-medium">
        {booking.checkedInAt && booking.status === "CONFIRMED" && (
          <CircleCheckIcon className="size-3 shrink-0 text-success" aria-hidden />
        )}
        <span className="truncate">{compact ? name.split(" ")[0] : name}</span>
      </span>
      {!compact && (
        <span className="mt-0.5 truncate text-muted-foreground">
          {clock12(booking.start)}–{clock12(booking.end)} · {lengthLabel(booking.minutes)}
          {booking.status === "HELD" ? " · being booked" : ""}
        </span>
      )}
    </button>
  );
}

function BlockStripe({
  block,
  spot,
  lane,
  lanes,
  compact,
}: {
  block: DeskBlock;
  spot: Placed;
  lane: number;
  lanes: number;
  compact: boolean;
}) {
  const label = REASON_LABEL[block.reason];
  return (
    <div
      title={`${label}${block.note ? `: ${block.note}` : ""}, ${clock12(block.from.slice(11))}–${clock12(block.to.slice(11))}`}
      data-block
      className={cn(
        "absolute z-0 overflow-hidden rounded-md border px-1.5 py-1 text-[11px] text-muted-foreground",
        HATCH,
      )}
      style={{
        top: spot.top + 1,
        height: Math.max(spot.height - 2, 14),
        left: `calc(${(lane / lanes) * 100}% + 2px)`,
        width: `calc(${100 / lanes}% - 4px)`,
      }}
    >
      {!compact && <span className="font-medium">{label}</span>}
    </div>
  );
}

export function BookingsCalendar({
  data,
  loading,
  mode,
  anchor,
  today,
  onMode,
  onAnchor,
  onOpen,
  onCreate,
}: {
  data: BookingCalendar | undefined;
  loading: boolean;
  mode: CalendarMode;
  anchor: string;
  today: string;
  onMode: (mode: CalendarMode) => void;
  onAnchor: (date: string) => void;
  onOpen: (booking: DeskBooking) => void;
  onCreate?: (at: { courtId: string; date: string; start: string }) => void;
}) {
  const now = useWallNow(data?.timezone ?? "Asia/Kolkata");
  const scroller = useRef<HTMLDivElement>(null);
  const hourPx = mode === "week" ? 48 : 64;

  const ready = Boolean(data);
  useEffect(() => {
    if (!ready || !scroller.current) return;
    const todayShown = mode === "day" ? anchor === today : mondayOf(anchor) === mondayOf(today);
    const nowHour = Math.floor((now % 1440) / 60);
    const target = todayShown ? Math.max(START_HOUR, Math.min(nowHour - 2, 18)) : 8;
    scroller.current.scrollTop = (target - START_HOUR) * hourPx;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scroll once per view, not every minute
  }, [ready, mode, hourPx, anchor, today]);

  const days =
    mode === "week" ? Array.from({ length: 7 }, (_, i) => addDays(mondayOf(anchor), i)) : [anchor];
  const step = mode === "week" ? 7 : 1;
  const title =
    mode === "week"
      ? `${fmt(days[0]!, { day: "numeric", month: "short" })} – ${fmt(days[6]!, { day: "numeric", month: "short", year: "numeric" })}`
      : fmt(anchor, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const bookings = data?.bookings ?? [];
  const blocks = data?.blocks ?? [];
  const courts = (data?.courts ?? []).filter(
    (c) => c.isActive || bookings.some((b) => b.courtId === c.id),
  );
  const laneOf = (courtId: string) =>
    Math.max(
      0,
      courts.findIndex((c) => c.id === courtId),
    );
  const live = bookings.filter((b) => b.status !== "CANCELLED").length;

  const columns =
    mode === "week"
      ? days.map((date) => ({ key: date, date, courtId: null as string | null, label: "" }))
      : courts.map((c) => ({ key: c.id, date: anchor, courtId: c.id, label: c.name }));

  return (
    <Widget>
      <WidgetHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {title}
            <span className="text-sm font-normal text-muted-foreground">
              · {live} {live === 1 ? "booking" : "bookings"}
            </span>
            {loading && <Spinner className="size-3.5 text-muted-foreground" />}
          </span>
        }
        icon={CalendarDaysIcon}
        action={
          <div className="me-2 flex flex-wrap items-center gap-2">
            <Segmented<CalendarMode>
              aria-label="Calendar range"
              className="w-auto shrink-0"
              value={mode}
              onChange={onMode}
              options={[
                { value: "day", label: "Day" },
                { value: "week", label: "Week" },
              ]}
            />
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label={mode === "week" ? "Previous week" : "Previous day"}
                onClick={() => onAnchor(addDays(anchor, -step))}
              >
                <ChevronLeftIcon />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAnchor(today)}
                disabled={days.includes(today)}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label={mode === "week" ? "Next week" : "Next day"}
                onClick={() => onAnchor(addDays(anchor, step))}
              >
                <ChevronRightIcon />
              </Button>
            </div>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-(--card-spacing) text-xs text-muted-foreground">
        {(Object.keys(BLOCK) as BookingStatus[]).map((status) => (
          <span key={status} className="flex items-center gap-1.5">
            <span
              className={cn("size-3 rounded-[3px] border", BLOCK[status].split(" hover:")[0])}
            />
            {BOOKING[status].label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className={cn("size-3 rounded-[3px] border", HATCH)} />
          Blocked
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-warning" />
          Not paid
        </span>
        <span className="flex items-center gap-1.5">
          <CircleCheckIcon className="size-3 text-success" />
          Checked in
        </span>
        {mode === "week" && courts.length > 1 && (
          <span className="ms-auto">
            Lanes in each day: {courts.map((c) => `${shortName(c.name)} ${c.name}`).join(" · ")}
          </span>
        )}
      </div>

      <div className="px-(--card-spacing)">
        {!data ? (
          <div className="flex h-96 items-center justify-center rounded-lg border text-sm text-muted-foreground">
            <Spinner className="me-2" /> Loading bookings…
          </div>
        ) : courts.length === 0 ? (
          <div className="flex h-60 flex-col items-center justify-center gap-1 rounded-lg border text-center text-sm">
            <span className="font-medium">No courts yet</span>
            <span className="text-muted-foreground">
              Add a court in Venues to see its bookings here.
            </span>
          </div>
        ) : (
          <ScrollAreaPrimitive.Root className="relative h-[min(640px,70vh)] overflow-hidden rounded-lg border">
            <ScrollAreaPrimitive.Viewport
              ref={scroller}
              className="size-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <div
                className={cn("grid", mode === "week" ? "min-w-[52rem]" : "min-w-[36rem]")}
                style={{
                  gridTemplateColumns: `3.5rem repeat(${columns.length}, minmax(9rem, 1fr))`,
                }}
              >
                <div className="sticky top-0 left-0 z-30 border-e border-b bg-card" />
                {columns.map((col) => {
                  const isToday = col.date === today;
                  const count = bookings.filter(
                    (b) =>
                      b.status !== "CANCELLED" &&
                      (col.courtId ? b.courtId === col.courtId : b.date === col.date),
                  ).length;
                  return (
                    <div
                      key={col.key}
                      className="sticky top-0 z-20 flex flex-col gap-1 border-b bg-card px-2 py-2 not-last:border-e"
                    >
                      {col.courtId ? (
                        <span className="truncate text-sm font-medium">{col.label}</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onAnchor(col.date);
                            onMode("day");
                          }}
                          className="flex items-baseline gap-1.5 rounded text-start hover:text-primary"
                          title="Open this day"
                        >
                          <span className="text-xs text-muted-foreground uppercase">
                            {fmt(col.date, { weekday: "short" })}
                          </span>
                          <span
                            className={cn(
                              "flex size-7 items-center justify-center rounded-full font-mono text-sm font-semibold tabular-nums",
                              isToday && "bg-primary text-primary-foreground",
                            )}
                          >
                            {fmt(col.date, { day: "numeric" })}
                          </span>
                        </button>
                      )}
                      {!col.courtId && courts.length > 1 && (
                        <span
                          className="grid text-[10px] text-muted-foreground"
                          style={{
                            gridTemplateColumns: `repeat(${courts.length}, minmax(0, 1fr))`,
                          }}
                        >
                          {courts.map((c) => (
                            <span key={c.id} className="truncate text-center">
                              {shortName(c.name)}
                            </span>
                          ))}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {count} {count === 1 ? "booking" : "bookings"}
                      </span>
                    </div>
                  );
                })}

                <div className="sticky left-0 z-10 border-e bg-card">
                  {HOURS.map((hour) => (
                    <div
                      key={hour}
                      className="relative border-t border-border/50 first:border-t-0"
                      style={{ height: hourPx }}
                    >
                      <span className="absolute top-1 end-2 font-mono text-[10px] text-muted-foreground tabular-nums">
                        {hourLabel(hour)}
                      </span>
                    </div>
                  ))}
                </div>

                {columns.map((col) => {
                  const lanes = col.courtId ? 1 : Math.max(1, courts.length);
                  const nowSpot = place(col.date, now, now + 1, hourPx);
                  const isToday = col.date === today;
                  return (
                    <div
                      key={col.key}
                      title={col.courtId && onCreate ? "Click a free time to book it" : undefined}
                      onClick={(e) => {
                        if (!col.courtId || !onCreate) return;
                        if ((e.target as HTMLElement).closest("[data-block]")) return;
                        const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
                        const minute = START_HOUR * 60 + Math.floor(((y / hourPx) * 60) / 30) * 30;
                        const date = minute >= 1440 ? addDays(col.date, 1) : col.date;
                        const m = minute % 1440;
                        onCreate({
                          courtId: col.courtId,
                          date,
                          start: `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`,
                        });
                      }}
                      className={cn(
                        "relative not-last:border-e",
                        isToday && mode === "week" && "bg-primary/[0.03]",
                        col.courtId && onCreate && "cursor-pointer hover:bg-muted/30",
                      )}
                    >
                      {HOURS.map((hour) => (
                        <div
                          key={hour}
                          className="border-t border-border/50 first:border-t-0"
                          style={{ height: hourPx }}
                        />
                      ))}
                      {blocks
                        .filter((b) => !col.courtId || b.courtId === col.courtId)
                        .map((b) => {
                          const spot = place(
                            col.date,
                            wallMinutes(b.from.slice(0, 10), b.from.slice(11)),
                            wallMinutes(b.to.slice(0, 10), b.to.slice(11)),
                            hourPx,
                          );
                          return spot ? (
                            <BlockStripe
                              key={`${b.id}-${col.key}`}
                              block={b}
                              spot={spot}
                              lane={col.courtId ? 0 : laneOf(b.courtId)}
                              lanes={lanes}
                              compact={!col.courtId}
                            />
                          ) : null;
                        })}
                      {bookings
                        .filter((b) => !col.courtId || b.courtId === col.courtId)
                        .map((b) => {
                          const start = wallMinutes(b.date, b.start);
                          const spot = place(col.date, start, start + b.minutes, hourPx);
                          return spot ? (
                            <BookingBlock
                              key={`${b.id}-${col.key}`}
                              booking={b}
                              spot={spot}
                              lane={col.courtId ? 0 : laneOf(b.courtId)}
                              lanes={lanes}
                              compact={!col.courtId}
                              onOpen={onOpen}
                            />
                          ) : null;
                        })}
                      {nowSpot && (
                        <span
                          className="pointer-events-none absolute inset-x-0 z-[2] h-0.5 bg-destructive"
                          style={{ top: nowSpot.top }}
                          aria-hidden
                        >
                          <span className="absolute -start-1 -top-[3px] size-2 rounded-full bg-destructive" />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollAreaPrimitive.Viewport>
            <ScrollBar />
            <ScrollBar orientation="horizontal" />
            <ScrollAreaPrimitive.Corner />
          </ScrollAreaPrimitive.Root>
        )}
      </div>
    </Widget>
  );
}
