import type { BookingStatus, PaymentStatus } from "@yoorker/contracts";
import { sportSchema } from "@yoorker/contracts";

import type { SportId } from "./data";
import type { IconName } from "./icons";

export type Sport = (typeof sportSchema.options)[number];

export const SPORT_OPTIONS = sportSchema.options;

const SPORT_NAME: Record<Sport, string> = {
  FOOTBALL: "Football",
  CRICKET: "Cricket",
  BADMINTON: "Badminton",
  PICKLEBALL: "Pickleball",
  TENNIS: "Tennis",
  BASKETBALL: "Basketball",
};

const SPORT_ID: Record<Sport, SportId> = {
  FOOTBALL: "football",
  CRICKET: "cricket",
  BADMINTON: "badminton",
  PICKLEBALL: "pickleball",
  TENNIS: "tennis",
  BASKETBALL: "basketball",
};

export const sportName = (sport: Sport) => SPORT_NAME[sport];
export const sportId = (sport: Sport) => SPORT_ID[sport];
export function courtLabel(name: string): string {
  const trimmed = name.trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function courtLine(name: string, sport: Sport): string {
  const court = courtLabel(name);
  const game = sportName(sport);
  return court.toLowerCase().includes(game.toLowerCase()) ? court : `${court} · ${game}`;
}

export const sportList = (sports: readonly Sport[]) =>
  sports
    .map((sport, i) => (i === 0 ? sportName(sport) : sportName(sport).toLowerCase()))
    .join(", ");

export function phoneLabel(phone: string): string {
  const india = /^\+91(\d{5})(\d{5})$/.exec(phone);
  return india ? `+91 ${india[1]} ${india[2]}` : phone;
}

export const paiseToRupees = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN");

export function distance(meters: number): string {
  if (meters < 1000) return `${Math.max(50, Math.round(meters / 50) * 50)} m`;
  const km = meters / 1000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

export function metersBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

export function clock(time: string): string {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export const timeRange = (start: string, end: string) => `${clock(start)} – ${clock(end)}`;

export function clockAt(iso: string): string {
  const d = new Date(iso);
  return clock(
    `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`,
  );
}

export function duration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  const hours = `${h} ${h === 1 ? "hour" : "hours"}`;
  return m === 0 ? hours : `${hours} ${m} min`;
}

export function localDate(now: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
  }
}

export function deviceToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LONG_WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const parts = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`);
  return { weekday: d.getUTCDay(), day: d.getUTCDate(), month: d.getUTCMonth() };
};

export const weekday = (date: string) => WEEKDAYS[parts(date).weekday]!;
export const dayOfMonth = (date: string) => parts(date).day;
export const monthName = (date: string) => LONG_MONTHS[parts(date).month]!;
export const monthShort = (date: string) => MONTHS[parts(date).month]!;

export function shortDate(date: string): string {
  const p = parts(date);
  return `${WEEKDAYS[p.weekday]} ${p.day} ${MONTHS[p.month]}`;
}

export function longDate(date: string): string {
  const p = parts(date);
  return `${LONG_WEEKDAYS[p.weekday]}, ${p.day} ${LONG_MONTHS[p.month]}`;
}

export function relativeDay(date: string, today: string): string {
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  return shortDate(date);
}

export function countdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function untilStart(ms: number): string {
  const minutes = Math.max(0, Math.round(ms / 60_000));
  if (minutes < 60) return `In ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `In ${hours}h ${minutes % 60}m`;
  const days = Math.round(hours / 24);
  return `In ${days} ${days === 1 ? "day" : "days"}`;
}

export const statusLabel = (status: BookingStatus, payment: PaymentStatus): string => {
  if (status === "CANCELLED") return payment === "REFUNDED" ? "Cancelled, refunded" : "Cancelled";
  if (status === "NO_SHOW") return "No-show";
  if (status === "COMPLETED") return "Played";
  if (status === "HELD") return "Not paid yet";
  if (status === "EXPIRED") return "Hold ended";
  return "Confirmed";
};

export function amenityIcon(amenity: string): IconName {
  const a = amenity.toLowerCase();
  if (/flood|light/.test(a)) return "lightbulb";
  if (/park/.test(a)) return "car";
  if (/shower|chang/.test(a)) return "shower";
  if (/water/.test(a)) return "drop";
  if (/first|aid|medic/.test(a)) return "first-aid";
  if (/caf|food|snack|drink/.test(a)) return "coffee";
  if (/ball|bib|kit|equip/.test(a)) return "ball";
  return "check-circle";
}
