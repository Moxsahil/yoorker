import { describe, expect, it } from "vitest";
import type { StoredWindow } from "../schedule/schedule-rules";
import { courtNow, type LiveBlock, type LiveBooking } from "./live-board";

type Booking = LiveBooking & { id: string };

const IST = "Asia/Kolkata";
const MONDAY = "2026-12-21";
const SUNDAY = "2026-12-27";

const ist = (local: string) => new Date(`${local}:00+05:30`);

const HOURS: StoredWindow[] = [
  { weekday: 1, opensMinute: 360, closesMinute: 1380 }, // Mon 06:00-23:00
  { weekday: 6, opensMinute: 1080, closesMinute: 1560 }, // Sat 18:00-02:00
];

const ALWAYS_OPEN: StoredWindow[] = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  opensMinute: 0,
  closesMinute: 1440,
}));

let ids = 0;
const booking = (
  from: string,
  to: string,
  status: Booking["status"] = "CONFIRMED",
  holdExpiresAt: string | null = null,
  changedAt: string = to,
): Booking => ({
  id: `b${++ids}`,
  startsAt: ist(from),
  endsAt: ist(to),
  status,
  holdExpiresAt: holdExpiresAt ? ist(holdExpiresAt) : null,
  statusChangedAt: ist(changedAt),
});

const block = (from: string, to: string, note: string | null = null): LiveBlock => ({
  startsAt: ist(from),
  endsAt: ist(to),
  reason: "MAINTENANCE",
  note,
});

const at = (
  now: string,
  court: { bookings?: Booking[]; blocks?: LiveBlock[]; windows?: StoredWindow[]; off?: boolean },
) =>
  courtNow({
    now: ist(now),
    today: now.slice(0, 10),
    timezone: IST,
    isActive: !court.off,
    windows: court.windows ?? HOURS,
    blocks: court.blocks ?? [],
    bookings: court.bookings ?? [],
  });

const day = (segments: ReturnType<typeof at>["day"]) =>
  segments.map(
    (s) =>
      `${s.startsAt.toLocaleTimeString("en-GB", { timeZone: IST, hour: "2-digit", minute: "2-digit" })}-${s.endsAt.toLocaleTimeString("en-GB", { timeZone: IST, hour: "2-digit", minute: "2-digit" })} ${s.kind}`,
  );

describe("courtNow", () => {
  it("is in play while a confirmed booking covers now, and lists what comes next", () => {
    const playing = booking(`${MONDAY}T18:00`, `${MONDAY}T19:00`);
    const next = booking(`${MONDAY}T19:00`, `${MONDAY}T20:00`);
    const paying = booking(`${MONDAY}T20:00`, `${MONDAY}T21:00`, "HELD", `${MONDAY}T18:33`);
    const later = booking(`${MONDAY}T21:30`, `${MONDAY}T22:30`);
    const last = booking(`${MONDAY}T22:30`, `${MONDAY}T23:00`);
    const court = at(`${MONDAY}T18:30`, { bookings: [last, later, paying, next, playing] });
    expect(court).toMatchObject({
      state: "IN_PLAY",
      booking: playing,
      until: ist(`${MONDAY}T19:00`),
      nextFreeAt: ist(`${MONDAY}T21:00`),
    });
    expect(court.upNext.map((b) => b.id)).toEqual([next.id, paying.id, later.id]);
  });

  it("shows a court as being booked while a player is still paying for the time under way", () => {
    const paying = booking(`${MONDAY}T19:00`, `${MONDAY}T20:00`, "HELD", `${MONDAY}T19:03`);
    expect(at(`${MONDAY}T19:01`, { bookings: [paying] })).toMatchObject({
      state: "BEING_BOOKED",
      booking: paying,
      until: ist(`${MONDAY}T19:03`),
      nextFreeAt: ist(`${MONDAY}T20:00`),
    });
  });

  it("is free until the next booking, block or closing time", () => {
    expect(at(`${MONDAY}T10:00`, {})).toMatchObject({
      state: "FREE",
      until: ist(`${MONDAY}T23:00`),
      booking: null,
      nextFreeAt: null,
    });
    const noon = booking(`${MONDAY}T12:00`, `${MONDAY}T13:00`);
    expect(at(`${MONDAY}T10:00`, { bookings: [noon] }).until).toEqual(ist(`${MONDAY}T12:00`));
    expect(
      at(`${MONDAY}T10:00`, {
        bookings: [noon],
        blocks: [block(`${MONDAY}T11:00`, `${MONDAY}T11:30`)],
      }).until,
    ).toEqual(ist(`${MONDAY}T11:00`));
  });

  it("is free for the rest of the day on a court that never closes", () => {
    const court = at(`${MONDAY}T10:00`, { windows: ALWAYS_OPEN });
    expect(court).toMatchObject({ state: "FREE", until: null });
    expect(day(court.day)).toEqual(["00:00-00:00 FREE"]);
  });

  it("stays unavailable until the last of back-to-back blocks ends", () => {
    const court = at(`${MONDAY}T08:30`, {
      blocks: [
        block(`${MONDAY}T09:00`, `${MONDAY}T10:00`),
        block(`${MONDAY}T08:00`, `${MONDAY}T09:00`, "Relaying the turf"),
      ],
      bookings: [booking(`${MONDAY}T10:00`, `${MONDAY}T11:00`)],
    });
    expect(court).toMatchObject({
      state: "UNAVAILABLE",
      unavailable: "BLOCKED",
      block: { reason: "MAINTENANCE", note: "Relaying the turf" },
      until: ist(`${MONDAY}T10:00`),
      nextFreeAt: ist(`${MONDAY}T11:00`),
    });
  });

  it("is closed outside opening hours and says when it opens next", () => {
    const early = booking(`${MONDAY}T06:00`, `${MONDAY}T07:00`);
    expect(at(`${MONDAY}T05:00`, { bookings: [early] })).toMatchObject({
      state: "UNAVAILABLE",
      unavailable: "CLOSED",
      until: ist(`${MONDAY}T06:00`),
      nextFreeAt: ist(`${MONDAY}T07:00`),
    });
    expect(at(`${MONDAY}T23:30`, {})).toMatchObject({
      state: "UNAVAILABLE",
      unavailable: "CLOSED",
      until: null,
      nextFreeAt: null,
    });
  });

  it("keeps a turned-off court unavailable, but still shows a group that is playing on it", () => {
    expect(at(`${MONDAY}T10:00`, { off: true })).toMatchObject({
      state: "UNAVAILABLE",
      unavailable: "TURNED_OFF",
      until: null,
      nextFreeAt: null,
      day: [],
    });
    const playing = booking(`${MONDAY}T09:30`, `${MONDAY}T10:30`);
    expect(at(`${MONDAY}T10:00`, { off: true, bookings: [playing] })).toMatchObject({
      state: "IN_PLAY",
      booking: playing,
      nextFreeAt: null,
    });
  });

  it("keeps a window that runs past midnight on the day it opened", () => {
    const court = at(`${SUNDAY}T00:30`, {});
    expect(court).toMatchObject({ state: "FREE", until: ist(`${SUNDAY}T02:00`) });
    expect(court.day).toEqual([
      { startsAt: ist("2026-12-26T18:00"), endsAt: ist(`${SUNDAY}T02:00`), kind: "FREE" },
    ]);
  });

  it("frees the court when a booking is completed early, so a walk-in can take the rest", () => {
    const finished = booking(
      `${MONDAY}T18:00`,
      `${MONDAY}T19:00`,
      "COMPLETED",
      null,
      `${MONDAY}T18:25`,
    );
    const free = at(`${MONDAY}T18:30`, { bookings: [finished] });
    expect(free).toMatchObject({ state: "FREE", until: ist(`${MONDAY}T23:00`) });
    expect(day(free.day)).toEqual(["06:00-18:00 FREE", "18:00-18:25 BOOKED", "18:25-23:00 FREE"]);
    const walkIn = booking(`${MONDAY}T18:30`, `${MONDAY}T19:30`);
    const court = at(`${MONDAY}T18:40`, { bookings: [finished, walkIn] });
    expect(court).toMatchObject({ state: "IN_PLAY", booking: walkIn });
    expect(day(court.day)).toEqual([
      "06:00-18:00 FREE",
      "18:00-18:25 BOOKED",
      "18:25-18:30 FREE",
      "18:30-19:30 BOOKED",
      "19:30-23:00 FREE",
    ]);
  });

  it("lays out the day as free, booked, being booked and blocked stretches", () => {
    const court = at(`${MONDAY}T07:30`, {
      blocks: [block(`${MONDAY}T08:00`, `${MONDAY}T10:00`)],
      bookings: [
        booking(`${MONDAY}T06:00`, `${MONDAY}T07:00`, "COMPLETED"),
        booking(`${MONDAY}T12:00`, `${MONDAY}T13:00`),
        booking(`${MONDAY}T14:00`, `${MONDAY}T15:00`, "HELD", `${MONDAY}T07:34`),
      ],
    });
    expect(day(court.day)).toEqual([
      "06:00-07:00 BOOKED",
      "07:00-08:00 FREE",
      "08:00-10:00 BLOCKED",
      "10:00-12:00 FREE",
      "12:00-13:00 BOOKED",
      "13:00-14:00 FREE",
      "14:00-15:00 HELD",
      "15:00-23:00 FREE",
    ]);
  });
});
