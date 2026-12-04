import type { VenuePage } from "@yoorker/contracts";

type Court = VenuePage["courts"][number];
type Sport = Court["sports"][number];
type Surface = Court["surface"];

export const SPORT_NAMES: Record<Sport, string> = {
  FOOTBALL: "Football",
  CRICKET: "Cricket",
  BADMINTON: "Badminton",
  PICKLEBALL: "Pickleball",
  TENNIS: "Tennis",
  BASKETBALL: "Basketball",
};

export const SURFACE_NAMES: Record<Surface, string> = {
  ARTIFICIAL_TURF: "Artificial turf",
  NATURAL_GRASS: "Natural grass",
  HARD_COURT: "Hard court",
  SYNTHETIC: "Synthetic",
  WOODEN: "Wooden floor",
  CLAY: "Clay",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function rupees(paise: number): string {
  return "₹" + Math.round(paise / 100).toLocaleString("en-IN");
}

/** "18:30" → "6:30 PM" */
export function clock(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function lengthLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} h` : "", m ? `${m} m` : ""].filter(Boolean).join(" ");
}

/** Today's date (YYYY-MM-DD) where the venue is, whatever the viewer's time zone. */
export function todayIn(timezone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export interface WallTime {
  date: string;
  minute: number;
}

export function wallTime(timezone: string, now = new Date()): WallTime {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)!.value;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minute: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

const minuteOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** A window past midnight belongs to the day it opened: at 00:30, 18:00–02:00 is last night. */
export function operatingDate(court: Pick<Court, "days">, now: WallTime): string {
  const yesterday = addDays(now.date, -1);
  const weekday = new Date(`${yesterday}T00:00:00Z`).getUTCDay() || 7;
  const lateNight = court.days
    .find((d) => d.weekday === weekday)
    ?.windows.some(
      (w) => minuteOf(w.closes) <= minuteOf(w.opens) && now.minute < minuteOf(w.closes),
    );
  return lateNight ? yesterday : now.date;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function dayLabels(date: string, today: string) {
  const d = new Date(`${date}T00:00:00Z`);
  const weekday = WEEKDAYS[d.getUTCDay()]!;
  const short = `${weekday}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  const top =
    date === today
      ? "Today"
      : date === addDays(today, -1)
        ? "Tonight"
        : date === addDays(today, 1)
          ? "Tmrw"
          : weekday;
  return { top, day: d.getUTCDate(), short };
}

export function placeLine(venue: Pick<VenuePage, "locality" | "city">): string {
  return [venue.locality, venue.city.name].filter(Boolean).join(", ");
}

export function sportsLine(venue: VenuePage): string {
  const sports = [...new Set(venue.courts.flatMap((c) => c.sports))];
  return sports.map((s) => SPORT_NAMES[s]).join(", ");
}

export function lowestHourly(venue: VenuePage): number | null {
  const prices = venue.courts
    .map((c) => c.fromPricePerHourPaise)
    .filter((p): p is number => p !== null);
  return prices.length > 0 ? Math.min(...prices) : null;
}
