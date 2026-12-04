import type { LiveSegment, LiveState, UnavailableReason } from "@yoorker/contracts";
import type { BlockReason, BookingStatus } from "@yoorker/db";
import { addDays } from "../pricing/pricing";
import { isoWeekday, localToUtc } from "../schedule/local-time";
import type { StoredWindow } from "../schedule/schedule-rules";

interface Span {
  startsAt: Date;
  endsAt: Date;
}

export interface LiveBooking extends Span {
  status: BookingStatus;
  holdExpiresAt: Date | null;
  statusChangedAt: Date;
}

export interface LiveBlock extends Span {
  reason: BlockReason;
  note: string | null;
}

export type DaySegment = Span & { kind: LiveSegment["kind"] };

export interface CourtNow<B extends LiveBooking> {
  state: LiveState;
  until: Date | null;
  unavailable: UnavailableReason | null;
  block: LiveBlock | null;
  booking: B | null;
  nextFreeAt: Date | null;
  upNext: B[];
  day: DaySegment[];
}

const UP_NEXT = 3;

const ms = (date: Date) => date.getTime();

const covers = (span: Span, t: number) => ms(span.startsAt) <= t && t < ms(span.endsAt);

const byStart = (a: Span, b: Span) => ms(a.startsAt) - ms(b.startsAt);

const played = (b: LiveBooking): Span =>
  b.status === "COMPLETED" && b.statusChangedAt < b.endsAt
    ? { startsAt: b.startsAt, endsAt: new Date(Math.max(ms(b.startsAt), ms(b.statusChangedAt))) }
    : b;

function windowsOn(windows: StoredWindow[], date: string, timezone: string): Span[] {
  const weekday = isoWeekday(date);
  return windows
    .filter((w) => w.weekday === weekday)
    .map((w) => ({
      startsAt: localToUtc(date, w.opensMinute, timezone),
      endsAt: localToUtc(date, w.closesMinute, timezone),
    }))
    .sort(byStart);
}

function merge(spans: Span[]): Span[] {
  const merged: Span[] = [];
  for (const span of [...spans].sort(byStart)) {
    const last = merged.at(-1);
    if (last && ms(span.startsAt) <= ms(last.endsAt)) {
      if (ms(span.endsAt) > ms(last.endsAt)) last.endsAt = span.endsAt;
    } else {
      merged.push({ ...span });
    }
  }
  return merged;
}

function chainEnd(first: Span, spans: Span[]): Date {
  let end = ms(first.endsAt);
  for (;;) {
    const next = spans.find((s) => ms(s.startsAt) <= end && ms(s.endsAt) > end);
    if (!next) return new Date(end);
    end = ms(next.endsAt);
  }
}

function segments(open: Span[], booked: Span[], held: Span[], blocked: Span[]): DaySegment[] {
  const day: DaySegment[] = [];
  for (const window of open) {
    const cuts = new Set([ms(window.startsAt), ms(window.endsAt)]);
    for (const span of [...booked, ...held, ...blocked]) {
      for (const t of [ms(span.startsAt), ms(span.endsAt)]) {
        if (t > ms(window.startsAt) && t < ms(window.endsAt)) cuts.add(t);
      }
    }
    const points = [...cuts].sort((a, b) => a - b);
    for (let i = 0; i + 1 < points.length; i++) {
      const from = points[i]!;
      const to = points[i + 1]!;
      const mid = (from + to) / 2;
      const kind: DaySegment["kind"] = blocked.some((s) => covers(s, mid))
        ? "BLOCKED"
        : booked.some((s) => covers(s, mid))
          ? "BOOKED"
          : held.some((s) => covers(s, mid))
            ? "HELD"
            : "FREE";
      const last = day.at(-1);
      if (last && last.kind === kind && ms(last.endsAt) === from) last.endsAt = new Date(to);
      else day.push({ startsAt: new Date(from), endsAt: new Date(to), kind });
    }
  }
  return day;
}

export function courtNow<B extends LiveBooking>(court: {
  now: Date;
  today: string;
  timezone: string;
  isActive: boolean;
  windows: StoredWindow[];
  blocks: LiveBlock[];
  bookings: B[];
}): CourtNow<B> {
  const { now, today, timezone, blocks } = court;
  const t = ms(now);
  const yesterday = addDays(today, -1);
  const lateNight = windowsOn(court.windows, yesterday, timezone).some((w) => covers(w, t));
  const day = lateNight ? yesterday : today;
  const dayWindows = merge(windowsOn(court.windows, day, timezone));
  const dayEnd = Math.max(
    ms(localToUtc(addDays(day, 1), 0, timezone)),
    ...dayWindows.map((w) => ms(w.endsAt)),
  );
  const open = merge(
    [yesterday, today, addDays(today, 1)].flatMap((d) => windowsOn(court.windows, d, timezone)),
  );

  const taking = court.bookings.filter((b) => b.status === "CONFIRMED" || b.status === "HELD");
  const busy: Span[] = [...taking, ...blocks];
  const freeAt = (): Date | null => {
    if (!court.isActive) return null;
    let at = t;
    for (let guard = 0; guard < 200; guard++) {
      const over = busy.filter((s) => covers(s, at));
      if (over.length > 0) {
        at = Math.max(...over.map((s) => ms(s.endsAt)));
        continue;
      }
      if (open.some((w) => covers(w, at))) return new Date(at);
      const next = open.find((w) => ms(w.startsAt) > at);
      if (!next) return null;
      at = ms(next.startsAt);
    }
    return null;
  };

  const base = {
    unavailable: null,
    block: null,
    booking: null,
    upNext: taking
      .filter((b) => ms(b.startsAt) > t && ms(b.startsAt) < dayEnd)
      .sort(byStart)
      .slice(0, UP_NEXT),
    day: court.isActive
      ? segments(
          dayWindows,
          court.bookings
            .filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED")
            .map(played),
          taking.filter((b) => b.status === "HELD"),
          blocks,
        )
      : [],
  };

  const playing = taking.find((b) => b.status === "CONFIRMED" && covers(b, t));
  if (playing) {
    return {
      ...base,
      state: "IN_PLAY",
      booking: playing,
      until: playing.endsAt,
      nextFreeAt: freeAt(),
    };
  }
  const holding = taking.find((b) => b.status === "HELD" && covers(b, t));
  if (holding) {
    const expires = holding.holdExpiresAt;
    return {
      ...base,
      state: "BEING_BOOKED",
      booking: holding,
      until: expires && expires < holding.endsAt ? expires : holding.endsAt,
      nextFreeAt: freeAt(),
    };
  }
  const block = blocks.find((k) => covers(k, t));
  if (block) {
    return {
      ...base,
      state: "UNAVAILABLE",
      unavailable: "BLOCKED",
      block,
      until: chainEnd(block, blocks),
      nextFreeAt: freeAt(),
    };
  }
  if (!court.isActive) {
    return {
      ...base,
      state: "UNAVAILABLE",
      unavailable: "TURNED_OFF",
      until: null,
      nextFreeAt: null,
    };
  }
  const openNow = open.find((w) => covers(w, t));
  if (!openNow) {
    return {
      ...base,
      state: "UNAVAILABLE",
      unavailable: "CLOSED",
      until: open.find((w) => ms(w.startsAt) > t)?.startsAt ?? null,
      nextFreeAt: freeAt(),
    };
  }
  const next = Math.min(
    ms(openNow.endsAt),
    ...busy.map((s) => ms(s.startsAt)).filter((start) => start > t),
  );
  return {
    ...base,
    state: "FREE",
    until: next <= dayEnd ? new Date(next) : null,
    nextFreeAt: null,
  };
}
