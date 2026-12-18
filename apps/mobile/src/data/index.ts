import { PHOTOS, SPORT_IMG } from "./images";

export type VenueId = "bfa" | "kbt" | "smh" | "glp" | "sky" | "bsl";
export type SportId =
  | "cricket"
  | "football"
  | "badminton"
  | "padel"
  | "pickleball"
  | "tennis"
  | "basketball"
  | "tabletennis";

export type Sport = { id: SportId; name: string };

export const SPORTS: Sport[] = [
  { id: "football", name: "Football" },
  { id: "cricket", name: "Box cricket" },
  { id: "badminton", name: "Badminton" },
  { id: "padel", name: "Padel" },
  { id: "pickleball", name: "Pickleball" },
  { id: "tennis", name: "Tennis" },
  { id: "basketball", name: "Basketball" },
  { id: "tabletennis", name: "Table tennis" },
];

export const sportImg = (id: SportId) => SPORT_IMG[id];

export type Place = {
  id: VenueId;
  name: string;
  area: string;
  km: string;
  sports: string;
  from: number;
  badge?: string;
  photo: number;
  pin: { x: number; y: number };
  note?: string;
  full?: boolean;
};

export const PLACES: Place[] = [
  {
    id: "kbt",
    name: "Kickback Turf",
    area: "Sector 52",
    km: "2.4 km",
    sports: "Football, box cricket",
    from: 1400,
    badge: "Floodlit",
    photo: PHOTOS.kbt[0],
    pin: { x: 0.5, y: 0.53 },
    note: "2 pitches free at 6 PM",
  },
  {
    id: "sky",
    name: "Skyline Five",
    area: "Sector 44",
    km: "1.2 km",
    sports: "Football",
    from: 1200,
    badge: "Rooftop",
    photo: PHOTOS.sky[0],
    pin: { x: 0.26, y: 0.38 },
    note: "Open at 6 and 7 PM",
  },
  {
    id: "glp",
    name: "Glasshouse Padel",
    area: "Sector 53",
    km: "4.0 km",
    sports: "Padel",
    from: 1600,
    badge: "New",
    photo: PHOTOS.glp[0],
    pin: { x: 0.77, y: 0.35 },
    note: "1 court free at 6 PM",
  },
  {
    id: "bfa",
    name: "Backfoot Arena",
    area: "Sector 43",
    km: "1.9 km",
    sports: "Box cricket",
    from: 1200,
    photo: PHOTOS.bfa[0],
    pin: { x: 0.6, y: 0.43 },
    full: true,
  },
  {
    id: "smh",
    name: "Smash Hall",
    area: "Sushant Lok 1",
    km: "3.1 km",
    sports: "Badminton, table tennis",
    from: 500,
    photo: PHOTOS.smh[0],
    pin: { x: 0.22, y: 0.63 },
    note: "4 courts free at 6 PM",
  },
  {
    id: "bsl",
    name: "Baseline Courts",
    area: "DLF Phase 4",
    km: "5.2 km",
    sports: "Pickleball, tennis, basketball",
    from: 2000,
    photo: PHOTOS.bsl[0],
    pin: { x: 0.81, y: 0.61 },
    note: "Tennis court free at 7 PM",
  },
];

export const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");

export type SlotState = "open" | "peak" | "few" | "booked";

export type Slot = { at: string; price: number; state: SlotState };

export const EVENING: Slot[] = [
  { at: "5:00 PM", price: 1400, state: "open" },
  { at: "6:00 PM", price: 1400, state: "open" },
  { at: "7:00 PM", price: 1800, state: "peak" },
  { at: "8:00 PM", price: 1800, state: "booked" },
  { at: "9:00 PM", price: 1400, state: "few" },
  { at: "10:00 PM", price: 1200, state: "open" },
];

export const DAYS = [
  { day: "Thu", date: 18, hint: "Today" },
  { day: "Fri", date: 19, hint: "₹1.4k" },
  { day: "Sat", date: 20, hint: "Full", off: true },
  { day: "Sun", date: 21, hint: "₹1.8k" },
  { day: "Mon", date: 22, hint: "₹1.2k" },
  { day: "Tue", date: 23, hint: "₹1.2k" },
  { day: "Wed", date: 24, hint: "₹1.2k" },
  { day: "Thu", date: 25, hint: "₹1.4k" },
];

export const PITCHES = [
  { id: "a", name: "Pitch A", detail: "5-a-side · Astro · Floodlit", price: 1400 },
  { id: "b", name: "Pitch B", detail: "7-a-side · Astro · Floodlit", price: 2200 },
];

export type Player = { initials: string; name: string; paid: boolean; note: string; tone: number };

export const PLAYERS: Player[] = [
  { initials: "AK", name: "You", paid: true, note: "Organiser · paid ₹1,400", tone: 0 },
  { initials: "RS", name: "Rohan Sharma", paid: true, note: "Paid at 2:14 PM", tone: 1 },
  { initials: "AD", name: "Aditi Desai", paid: true, note: "Paid at 3:02 PM", tone: 4 },
  { initials: "KM", name: "Kabir Malhotra", paid: false, note: "₹280 due", tone: 2 },
  { initials: "MI", name: "Meera Iyer", paid: false, note: "₹280 due · reminded 1h ago", tone: 3 },
];

export const HERE = { area: "Sector 29", city: "Gurugram" };

export const AREAS = [
  "Sector 29",
  "Golf Course Road",
  "DLF Phase 4",
  "Sohna Road",
  "Cyber City",
  "Sector 56",
];
