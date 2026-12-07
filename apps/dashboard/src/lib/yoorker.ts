import { addDays } from "./period";

export type Role = "OWNER" | "MANAGER" | "STAFF";
export type Sport = "FOOTBALL" | "CRICKET" | "BADMINTON" | "PICKLEBALL" | "TENNIS" | "BASKETBALL";
export type Surface =
  "ARTIFICIAL_TURF" | "NATURAL_GRASS" | "HARD_COURT" | "SYNTHETIC" | "WOODEN" | "CLAY";

export interface Me {
  user: {
    id: string;
    name: string | null;
    email: string | null;
    phone: string | null;
    phoneVerified: boolean;
  };
  memberships: {
    organisationId: string;
    role: Role;
    title: string | null;
    access: Access[];
    venueIds: string[] | null;
  }[];
}

export const ACCESS = [
  "bookings",
  "checkin",
  "customers",
  "venues",
  "reports",
  "earnings",
  "settings",
] as const;
export type Access = (typeof ACCESS)[number];

export const roleForAccess = (access: readonly Access[]): Role =>
  access.includes("settings") ? "MANAGER" : "STAFF";

export interface TeamMember {
  id: string;
  status: "ACTIVE" | "INVITED";
  name: string | null;
  email: string | null;
  phone: string | null;
  role: Role;
  title: string | null;
  access: Access[];
  venueIds: string[] | null;
  lastSignInAt: string | null;
}

export type DashboardSection =
  | "overview"
  | "bookings"
  | "live"
  | "venues"
  | "availability"
  | "customers"
  | "staff"
  | "earnings"
  | "offers"
  | "analytics"
  | "reviews"
  | "marketing"
  | "settings";

export interface Organisation {
  id: string;
  name: string;
  role: Role;
}

export interface VenuePhoto {
  id: string;
  venueId: string;
  url: string;
  position: number;
  createdAt: string;
}

export interface Venue {
  id: string;
  organisationId: string;
  slug: string;
  name: string;
  address: string;
  city: { slug: string; name: string; state: string };
  locality: string | null;
  pincode: string | null;
  location: { lat: number; lng: number };
  timezone: string;
  amenities: string[];
  rules: string[];
  isActive: boolean;
}

export interface Court {
  id: string;
  venueId: string;
  name: string;
  sports: Sport[];
  surface: Surface;
  capacity: number;
  isActive: boolean;
}

export interface CourtDuration {
  minutes: number;
  label: string | null;
  sport: Sport | null;
  pricePaise: number | null;
}

export interface CourtSchedule {
  courtId: string;
  timezone: string;
  startStepMinutes: number;
  durations: CourtDuration[];
  alwaysOpen: boolean;
  days: { weekday: number; windows: { opens: string; closes: string }[] }[];
}

export interface PriceRule {
  name: string;
  weekdays: number[];
  onDate: string | null;
  from: string;
  to: string;
  minutes: number | null;
  unit: "PER_HOUR" | "PER_BOOKING";
  pricePaise: number;
  priority: number;
}

export interface CourtPrices {
  courtId: string;
  basePricePerHourPaise: number | null;
  rules: PriceRule[];
}

export type SlotStatus = "FREE" | "HELD" | "BOOKED" | "BLOCKED" | "PAST";
export type BlockReason = "MAINTENANCE" | "PRIVATE_EVENT" | "HOLIDAY" | "OTHER";

export interface Slot {
  startsAt: string;
  endsAt: string;
  start: string;
  end: string;
  status: SlotStatus;
  pricePaise: number | null;
  ruleName: string | null;
}

export interface CourtSlots {
  courtId: string;
  date: string;
  minutes: number;
  timezone: string;
  slots: Slot[];
}

export interface GridCell {
  start: string;
  startsAt: string;
  endsAt: string;
  status: SlotStatus;
  blockId: string | null;
  blockReason: BlockReason | null;
}

export interface CourtGrid {
  courtId: string;
  timezone: string;
  startStepMinutes: number;
  days: { date: string; cells: GridCell[] }[];
}

export type BookingStatus = "HELD" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type PaymentStatus = "NOT_PAID" | "PAID" | "REFUNDED";
export type BookingSource = "ONLINE" | "WALK_IN" | "PHONE";
export type PaymentMode = "CASH" | "UPI" | "CARD";

export interface DeskBooking {
  id: string;
  reference: string;
  courtId: string;
  courtName: string;
  date: string;
  start: string;
  end: string;
  startsAt: string;
  endsAt: string;
  minutes: number;
  sport: Sport;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  source: BookingSource;
  holdExpiresAt: string | null;
  player: { name: string | null; phone: string | null; phoneMasked: boolean };
  pricePaise: number;
  discountPaise: number;
  paymentMode: PaymentMode | null;
  priceSource: "BOOKING_RULE" | "PACKAGE" | "HOURLY";
  priceRuleName: string | null;
  createdAt: string;
  statusChangedAt: string;
  checkedInAt: string | null;
  checkedInBy: string | null;
}

export interface Arrivals {
  venueId: string;
  timezone: string;
  date: string;
  bookings: DeskBooking[];
}

export type LiveState = "IN_PLAY" | "BEING_BOOKED" | "FREE" | "UNAVAILABLE";
export type UnavailableReason = "BLOCKED" | "CLOSED" | "TURNED_OFF";

export interface LiveSegment {
  startsAt: string;
  endsAt: string;
  kind: "FREE" | "BOOKED" | "HELD" | "BLOCKED";
}

export interface LiveCourt {
  id: string;
  name: string;
  sports: Sport[];
  isActive: boolean;
  state: LiveState;
  until: string | null;
  unavailable: UnavailableReason | null;
  block: { reason: BlockReason; note: string | null } | null;
  booking: DeskBooking | null;
  nextFreeAt: string | null;
  upNext: DeskBooking[];
  day: LiveSegment[];
}

export interface LiveBoard {
  venueId: string;
  timezone: string;
  date: string;
  now: string;
  courts: LiveCourt[];
}

export interface DeskSlot extends Slot {
  started: boolean;
}

export interface DeskSlots {
  courtId: string;
  date: string;
  minutes: number;
  timezone: string;
  slots: DeskSlot[];
}

export interface CustomerLookup {
  phone: string;
  name: string | null;
  bookings: number;
  lastPlayedOn: string | null;
}

export interface NewDeskBooking {
  courtId: string;
  date: string;
  startsAt: string;
  minutes: number;
  sport?: Sport;
  source: "WALK_IN" | "PHONE";
  playerName: string;
  playerPhone: string | null;
  discountPaise: number;
  paid: boolean;
  paymentMode: PaymentMode | null;
  idempotencyKey: string;
}

export interface DeskBlock {
  id: string;
  courtId: string;
  startsAt: string;
  endsAt: string;
  from: string;
  to: string;
  reason: BlockReason;
  note: string | null;
}

export interface BookingCalendar {
  venueId: string;
  timezone: string;
  from: string;
  days: number;
  courts: { id: string; name: string; sports: Sport[]; isActive: boolean }[];
  bookings: DeskBooking[];
  blocks: DeskBlock[];
}

export type BookingListView = "today" | "upcoming" | "past";

export interface BookingList {
  items: DeskBooking[];
  nextCursor: string | null;
}

export interface OverviewMoney {
  collectedPaise: number;
  toCollectPaise: number;
  refundedPaise: number;
}

export interface OverviewCourt {
  courtId: string;
  bookings: number;
  bookedMinutes: number;
  collectedPaise: number | null;
}

export interface OverviewPeriod {
  from: string;
  to: string;
  days: number;
  bookings: number;
  cancelled: number;
  noShows: number;
  atDesk: number;
  bookedMinutes: number;
  customers: number;
  newCustomers: number;
  money: OverviewMoney | null;
  courts: OverviewCourt[];
}

export interface OverviewPoint {
  bookings: number;
  collectedPaise: number | null;
}

export type ActivityKind = "BOOKED" | "CHECKED_IN" | "NO_SHOW" | "CANCELLED";

export interface OverviewActivity {
  kind: ActivityKind;
  at: string;
  booking: DeskBooking;
}

export interface VenueOverview {
  venueId: string;
  timezone: string;
  now: string;
  current: OverviewPeriod & {
    byDay: (OverviewPoint & { date: string })[];
    byHour: (OverviewPoint & { hour: number })[];
  };
  previous: OverviewPeriod;
  today: {
    date: string;
    bookings: number;
    checkedIn: number;
    toCome: number;
    unpaid: DeskBooking[];
  };
  upcoming: { nextSevenDays: number; notPaid: number; next: DeskBooking[] };
  activity: OverviewActivity[];
}

export const SPORT_LABEL: Record<Sport, string> = {
  FOOTBALL: "Football",
  CRICKET: "Cricket",
  BADMINTON: "Badminton",
  PICKLEBALL: "Pickleball",
  TENNIS: "Tennis",
  BASKETBALL: "Basketball",
};

export const SURFACE_LABEL: Record<Surface, string> = {
  ARTIFICIAL_TURF: "Artificial turf",
  NATURAL_GRASS: "Natural grass",
  HARD_COURT: "Hard court",
  SYNTHETIC: "Synthetic",
  WOODEN: "Wooden",
  CLAY: "Clay",
};

export const REASON_LABEL: Record<BlockReason, string> = {
  MAINTENANCE: "Maintenance",
  PRIVATE_EVENT: "Private event",
  HOLIDAY: "Holiday",
  OTHER: "Other",
};

export const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function inr(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
}

export function inrCompact(paise: number): string {
  const rupees = paise / 100;
  if (rupees >= 100000) return `₹${(rupees / 100000).toFixed(rupees >= 1000000 ? 0 : 1)}L`;
  if (rupees >= 1000) return `₹${(rupees / 1000).toFixed(rupees >= 10000 ? 0 : 1)}K`;
  return `₹${Math.round(rupees)}`;
}

export const QUARTER_HOURS = Array.from({ length: 96 }, (_, i) => {
  const m = i * 15;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

export function lengthLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} h` : "", m ? `${m} m` : ""].filter(Boolean).join(" ");
}

export function todayAt(timeZone = "Asia/Kolkata", offsetDays = 0): string {
  const now = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export interface WallTime {
  date: string;
  minute: number;
}

export function wallTimeAt(timeZone: string, at: number = Date.now()): WallTime {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)!.value;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minute: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export const clockMinute = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** A window past midnight belongs to the day it opened: at 00:30, 18:00–02:00 is last night. */
export function operatingDate(days: CourtSchedule["days"], at: WallTime): string {
  const yesterday = addDays(at.date, -1);
  const weekday = new Date(`${yesterday}T12:00:00Z`).getUTCDay() || 7;
  const lateNight = days
    .find((d) => d.weekday === weekday)
    ?.windows.some(
      (w) => clockMinute(w.closes) <= clockMinute(w.opens) && at.minute < clockMinute(w.closes),
    );
  return lateNight ? yesterday : at.date;
}

export function dayLabel(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
