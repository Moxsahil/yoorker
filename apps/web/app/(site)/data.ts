export type SportId =
  | "football"
  | "cricket"
  | "badminton"
  | "padel"
  | "pickleball"
  | "tennis"
  | "basketball"
  | "tabletennis";

export type Sport = { id: SportId; name: string; venues: number };

export const SPORTS: Sport[] = [
  { id: "football", name: "Football", venues: 14 },
  { id: "cricket", name: "Box cricket", venues: 9 },
  { id: "badminton", name: "Badminton", venues: 11 },
  { id: "padel", name: "Padel", venues: 4 },
  { id: "pickleball", name: "Pickleball", venues: 6 },
  { id: "tennis", name: "Tennis", venues: 5 },
  { id: "basketball", name: "Basketball", venues: 3 },
  { id: "tabletennis", name: "Table tennis", venues: 7 },
];

export const sportImg = (id: SportId) => `/images/sports/${id}.webp`;

export type Place = { area: string; city: string; citySlug: string };

export const HERE: Place = { area: "Sector 29", city: "Gurugram", citySlug: "gurugram" };

export const CITIES: { slug: string; name: string; live: boolean }[] = [
  { slug: "gurugram", name: "Gurugram", live: true },
  { slug: "delhi", name: "Delhi", live: false },
  { slug: "noida", name: "Noida", live: false },
  { slug: "bengaluru", name: "Bengaluru", live: false },
  { slug: "mumbai", name: "Mumbai", live: false },
  { slug: "pune", name: "Pune", live: false },
];

export const sportPage = (sport: SportId, city: string = HERE.citySlug) =>
  `/turfs/${city}/${sport}`;

export type Venue = {
  id: string;
  name: string;
  sports: string;
  area: string;
  km: string;
  from: number;
  badge: string;
  note?: string;
  photo: string;
  tonight: string[];
  full?: boolean;
  pin: { x: string; y: string };
};

export const VENUES: Venue[] = [
  {
    id: "kbt",
    name: "Kickback Turf",
    sports: "Football, box cricket",
    area: "Sector 52",
    km: "2.4 km",
    from: 1400,
    badge: "Floodlit",
    note: "2 pitches free at 6 PM",
    photo: "/images/venues/kbt-2.webp",
    tonight: ["6:00 PM", "7:00 PM", "9:00 PM"],
    pin: { x: "48%", y: "38%" },
  },
  {
    id: "sky",
    name: "Skyline Five",
    sports: "Football",
    area: "Sector 44",
    km: "1.2 km",
    from: 1200,
    badge: "Rooftop",
    note: "Open at 6 and 7 PM",
    photo: "/images/venues/sky-1.webp",
    tonight: ["6:00 PM", "7:00 PM"],
    pin: { x: "28%", y: "24%" },
  },
  {
    id: "glp",
    name: "Glasshouse Padel",
    sports: "Padel",
    area: "Sector 53",
    km: "4.0 km",
    from: 1600,
    badge: "New",
    note: "1 court free at 6 PM",
    photo: "/images/venues/glp-1.webp",
    tonight: ["6:00 PM", "8:00 PM"],
    pin: { x: "70%", y: "20%" },
  },
  {
    id: "smh",
    name: "Smash Hall",
    sports: "Badminton, table tennis",
    area: "Sushant Lok 1",
    km: "3.1 km",
    from: 500,
    badge: "Indoor",
    note: "4 courts free at 6 PM",
    photo: "/images/venues/smh-1.webp",
    tonight: ["6:00 PM", "7:00 PM", "8:00 PM"],
    pin: { x: "62%", y: "74%" },
  },
  {
    id: "bsl",
    name: "Baseline Courts",
    sports: "Pickleball, tennis",
    area: "DLF Phase 4",
    km: "5.2 km",
    from: 2000,
    badge: "Floodlit",
    note: "Tennis court free at 7 PM",
    photo: "/images/venues/bsl-1.webp",
    tonight: ["7:00 PM", "9:00 PM"],
    pin: { x: "82%", y: "58%" },
  },
  {
    id: "bfa",
    name: "Backfoot Arena",
    sports: "Box cricket",
    area: "Sector 43",
    km: "1.9 km",
    from: 1200,
    badge: "Full tonight",
    photo: "/images/venues/bfa-1.webp",
    tonight: [],
    full: true,
    pin: { x: "20%", y: "70%" },
  },
];

export const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");

export type SlotKind = "open" | "peak" | "few" | "booked";
export type Slot = { at: string; price: number; kind: SlotKind };

export const slot = (at: string, price: number, kind: SlotKind = "open"): Slot => ({
  at,
  price,
  kind,
});

export const EVENING: Slot[] = [
  slot("5:00 PM", 1400),
  slot("6:00 PM", 1400),
  slot("7:00 PM", 1800, "peak"),
  slot("8:00 PM", 1800, "booked"),
  slot("9:00 PM", 1400, "few"),
  slot("10:00 PM", 1200),
];

export const TONIGHT_ROWS: { venue: Venue; slots: Slot[] }[] = [
  { venue: VENUES[0]!, slots: EVENING },
  {
    venue: VENUES[1]!,
    slots: [
      slot("5:00 PM", 1200),
      slot("6:00 PM", 1200),
      slot("7:00 PM", 1200),
      slot("8:00 PM", 1200, "booked"),
      slot("9:00 PM", 1200, "booked"),
      slot("10:00 PM", 1000),
    ],
  },
  {
    venue: VENUES[2]!,
    slots: [
      slot("5:00 PM", 1600),
      slot("6:00 PM", 1600, "few"),
      slot("7:00 PM", 1600, "booked"),
      slot("8:00 PM", 1900, "peak"),
      slot("9:00 PM", 1600),
      slot("10:00 PM", 1400),
    ],
  },
  {
    venue: VENUES[3]!,
    slots: [
      slot("5:00 PM", 500),
      slot("6:00 PM", 500),
      slot("7:00 PM", 600, "peak"),
      slot("8:00 PM", 600, "few"),
      slot("9:00 PM", 500),
      slot("10:00 PM", 500),
    ],
  },
];

export const AREAS: [string, number][] = [
  ["Sector 29", 6],
  ["Golf Course Road", 5],
  ["Sector 52", 4],
  ["Sohna Road", 4],
  ["DLF Phase 4", 3],
  ["Sector 44", 3],
  ["Sushant Lok 1", 2],
  ["Sector 57", 2],
];

export const POPULAR = [
  "Football tonight",
  "Padel under ₹1,500",
  "Floodlit turfs",
  "Box cricket Sunday",
];

export const HINTS = [
  "football",
  "Sector 29",
  "padel",
  "Kickback Turf",
  "box cricket",
  "badminton",
];

export type Player = { initials: string; name: string; paid: boolean; tone: number };

export const PLAYERS: Player[] = [
  { initials: "AK", name: "You", paid: true, tone: 0 },
  { initials: "RS", name: "Rohan", paid: true, tone: 1 },
  { initials: "AD", name: "Aditi", paid: true, tone: 2 },
  { initials: "NM", name: "Nikhil", paid: false, tone: 3 },
  { initials: "VJ", name: "Varun", paid: false, tone: 3 },
];
