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

export type Court = { n: string; d: string; x: number; s: SportId[] };

export type Venue = {
  id: VenueId;
  name: string;
  unit: string;
  area: string;
  sports: SportId[];
  base: number;
  times: [number, number][];
  word: string;
  section: string;
  courts: Court[];
  rating: number;
  ratings: number;
  km: number;
  openTill: string;
  address: string;
  kind: "Outdoor" | "Indoor" | "Rooftop";
  facilities: string[];
  label: string;
};

export const V: Record<VenueId, Venue> = {
  bfa: {
    id: "bfa",
    name: "Backfoot Arena",
    unit: "Net 2",
    area: "Sector 43",
    sports: ["cricket"],
    base: 1200,
    times: [
      [18, 30],
      [19, 0],
      [20, 30],
    ],
    word: "net",
    section: "Nets",
    courts: [
      { n: "Net 1", d: "Full length, turf pitch", x: 0, s: ["cricket"] },
      { n: "Net 2", d: "Full length, matting pitch", x: 0, s: ["cricket"] },
      { n: "Net 3", d: "Practice net, bowling machine", x: 300, s: ["cricket"] },
    ],
    rating: 4.7,
    ratings: 312,
    km: 1.2,
    openTill: "11 PM",
    address: "Plot 18, Sector 43, Gurugram",
    kind: "Indoor",
    facilities: [
      "Floodlights",
      "Parking",
      "Bats and balls",
      "Washrooms",
      "Changing room",
      "Drinking water",
      "First aid",
      "Cafe",
    ],
    label: "Box cricket",
  },
  kbt: {
    id: "kbt",
    name: "Kickback Turf",
    unit: "Pitch 1",
    area: "Sector 52",
    sports: ["football", "cricket"],
    base: 1600,
    times: [
      [18, 0],
      [20, 0],
      [21, 0],
    ],
    word: "pitch",
    section: "Pitches",
    courts: [
      { n: "Pitch 1", d: "5-a-side, artificial turf", x: 0, s: ["football", "cricket"] },
      { n: "Pitch 2", d: "7-a-side, artificial turf", x: 800, s: ["football"] },
    ],
    rating: 4.6,
    ratings: 208,
    km: 1.9,
    openTill: "midnight",
    address: "Block C, Sector 52, Gurugram",
    kind: "Outdoor",
    facilities: [
      "Floodlights",
      "Parking",
      "Balls and bibs",
      "Washrooms",
      "Changing room",
      "Drinking water",
      "Seating",
      "First aid",
    ],
    label: "Football, box cricket",
  },
  smh: {
    id: "smh",
    name: "Smash Hall",
    unit: "Court 3",
    area: "Sushant Lok 1",
    sports: ["badminton", "tabletennis"],
    base: 400,
    times: [
      [17, 0],
      [19, 0],
      [21, 0],
    ],
    word: "court",
    section: "Courts and tables",
    courts: [
      { n: "Court 1", d: "Wooden floor, synthetic mat", x: 0, s: ["badminton"] },
      { n: "Court 2", d: "Wooden floor, synthetic mat", x: 0, s: ["badminton"] },
      { n: "Court 3", d: "Wooden floor, synthetic mat", x: 0, s: ["badminton"] },
      { n: "Table 1", d: "Table tennis", x: 0, s: ["tabletennis"] },
    ],
    rating: 4.8,
    ratings: 541,
    km: 2.3,
    openTill: "10 PM",
    address: "C Block market, Sushant Lok 1, Gurugram",
    kind: "Indoor",
    facilities: [
      "Air cooled",
      "Rackets to rent",
      "Parking",
      "Washrooms",
      "Lockers",
      "Drinking water",
      "Showers",
      "Seating",
    ],
    label: "Badminton, table tennis",
  },
  glp: {
    id: "glp",
    name: "Glasshouse Padel",
    unit: "Court 1",
    area: "Sector 53",
    sports: ["padel"],
    base: 1800,
    times: [
      [16, 30],
      [18, 0],
      [20, 30],
    ],
    word: "court",
    section: "Courts",
    courts: [
      { n: "Court 1", d: "Doubles, glass walls", x: 0, s: ["padel"] },
      { n: "Court 2", d: "Doubles, glass walls", x: 0, s: ["padel"] },
    ],
    rating: 4.9,
    ratings: 96,
    km: 2.9,
    openTill: "11 PM",
    address: "Golf Course Road, Sector 53, Gurugram",
    kind: "Outdoor",
    facilities: [
      "Floodlights",
      "Rackets to rent",
      "Parking",
      "Washrooms",
      "Showers",
      "Lockers",
      "Drinking water",
      "Cafe",
    ],
    label: "Padel",
  },
  sky: {
    id: "sky",
    name: "Skyline Five",
    unit: "Rooftop pitch",
    area: "Sector 44",
    sports: ["football"],
    base: 1500,
    times: [
      [18, 30],
      [19, 30],
      [21, 30],
    ],
    word: "pitch",
    section: "Pitch",
    courts: [{ n: "Rooftop pitch", d: "5-a-side, artificial turf", x: 0, s: ["football"] }],
    rating: 4.5,
    ratings: 174,
    km: 2.4,
    openTill: "midnight",
    address: "Fifth floor, Plot 60, Sector 44, Gurugram",
    kind: "Rooftop",
    facilities: [
      "Floodlights",
      "Balls and bibs",
      "Washrooms",
      "Changing room",
      "Drinking water",
      "Seating",
    ],
    label: "Rooftop football",
  },
  bsl: {
    id: "bsl",
    name: "Baseline Courts",
    unit: "Court 2",
    area: "DLF Phase 4",
    sports: ["pickleball", "tennis", "basketball"],
    base: 700,
    times: [
      [16, 0],
      [17, 0],
      [18, 0],
    ],
    word: "court",
    section: "Courts",
    courts: [
      { n: "Court 1", d: "Pickleball, acrylic surface", x: 0, s: ["pickleball"] },
      { n: "Court 2", d: "Pickleball, acrylic surface", x: 0, s: ["pickleball"] },
      { n: "Tennis court", d: "Hard court", x: 200, s: ["tennis"] },
      { n: "Half court", d: "Basketball, outdoor hoop", x: 0, s: ["basketball"] },
    ],
    rating: 4.4,
    ratings: 63,
    km: 2.1,
    openTill: "10 PM",
    address: "Galleria lane, DLF Phase 4, Gurugram",
    kind: "Outdoor",
    facilities: [
      "Floodlights",
      "Rackets to rent",
      "Parking",
      "Washrooms",
      "Drinking water",
      "Seating",
    ],
    label: "Pickleball, tennis, basketball",
  },
};

export const VENUE_IDS: VenueId[] = ["bfa", "kbt", "smh", "glp", "sky", "bsl"];
export const BY_DISTANCE: VenueId[] = ["bfa", "kbt", "bsl", "smh", "sky", "glp"];

export const SPORTS: { id: SportId; name: string }[] = [
  { id: "cricket", name: "Cricket" },
  { id: "football", name: "Football" },
  { id: "badminton", name: "Badminton" },
  { id: "padel", name: "Padel" },
  { id: "pickleball", name: "Pickleball" },
  { id: "tennis", name: "Tennis" },
  { id: "basketball", name: "Basketball" },
  { id: "tabletennis", name: "Table tennis" },
];

export const SPORT_LABEL: Record<SportId, string> = {
  cricket: "Box cricket",
  football: "Football",
  badminton: "Badminton",
  padel: "Padel",
  pickleball: "Pickleball",
  tennis: "Tennis",
  basketball: "Basketball",
  tabletennis: "Table tennis",
};

export const SPORT_TILE: Record<SportId, string> = {
  cricket: "#2E6B3A",
  football: "#245A44",
  badminton: "#1F6B6B",
  padel: "#2E62A8",
  pickleball: "#2A4A86",
  tennis: "#B3502A",
  basketball: "#4A4F57",
  tabletennis: "#8A5A2E",
};

export const DAYS = ["Today", "Tomorrow", "Wed 9", "Thu 10", "Fri 11", "Sat 12", "Sun 13"];
export const LONG = [
  "Today",
  "Tomorrow",
  "Wed 9 Dec",
  "Thu 10 Dec",
  "Fri 11 Dec",
  "Sat 12 Dec",
  "Sun 13 Dec",
];
export const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const STRIP = [
  { top: "Today", num: "7" },
  { top: "Tue", num: "8" },
  { top: "Wed", num: "9" },
  { top: "Thu", num: "10" },
  { top: "Fri", num: "11" },
  { top: "Sat", num: "12" },
  { top: "Sun", num: "13" },
];
export const NOW = 870;
export const OPEN = 360;
export const SHUT = 1380;
export const FEE = 20;

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
export const clock = (mins: number, ap: boolean) => {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return ((h + 11) % 12) + 1 + ":" + (m < 10 ? "0" : "") + m + (ap ? (h < 12 ? " AM" : " PM") : "");
};
export const longDay = (i: number) =>
  i === 0 ? "Today" : i === 1 ? "Tomorrow" : WEEK[i % 7] + " " + (7 + i) + " Dec";

export type Pick = { day: number; at: number; dur: number; court: number };

export const span = (p: { at: number; dur: number }) => {
  const end = p.at + p.dur;
  const same = p.at < 720 === end < 720;
  return clock(p.at, !same) + " – " + clock(end, true);
};
export const lasts = (d: number) =>
  d % 60 ? Math.floor(d / 60) + ".5 hours" : d === 60 ? "1 hour" : d / 60 + " hours";
const round50 = (n: number) => Math.round(n / 50) * 50;

export const slotsFor = (id: VenueId, day: number) =>
  V[id].times.map(([h, m]) => {
    const at = h * 60 + m + (day % 3) * 30;
    return {
      id,
      day,
      at,
      time: clock(at, true),
      cost:
        V[id].base +
        (at >= 1200 ? Math.round((V[id].base * 0.2) / 50) * 50 : 0) +
        (day > 4 ? Math.round((V[id].base * 0.1) / 50) * 50 : 0),
    };
  });

export const costOf = (id: VenueId, p: Pick) =>
  Math.round(
    ((V[id].base +
      V[id].courts[p.court].x +
      (p.at >= 1200 ? round50(V[id].base * 0.2) : 0) +
      (p.day % 7 > 4 ? round50(V[id].base * 0.1) : 0)) *
      p.dur) /
      60,
  );

const hash = (s: string) => {
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return (h * 7919 + 1301) % 9973;
};

export const taken = (id: VenueId, day: number, court: number, at: number) => {
  if (id === "bfa" && day === 0 && court === 0 && at >= 1140 && at < 1200) return true;
  if (
    V[id].courts[court].n === V[id].unit &&
    slotsFor(id, day).some((s) => at >= s.at && at < s.at + 60)
  )
    return false;
  const h = Math.floor(at / 60);
  return hash(id + day + "-" + court + "-" + h) % 100 < (h > 16 && h < 22 ? 78 : 34);
};

export const isFree = (id: VenueId, p: Pick) => {
  if (p.at + p.dur > SHUT || (p.day === 0 && p.at < NOW)) return false;
  for (let t = p.at; t < p.at + p.dur; t += 30) if (taken(id, p.day, p.court, t)) return false;
  return true;
};

export const unitOf = (id: VenueId) => V[id].courts.findIndex((c) => c.n === V[id].unit);

export type Booking = { id: VenueId; pick: Pick; cut?: number; by?: string; code?: string };

export const MINE: Booking = {
  id: "bfa",
  pick: { day: 0, at: 1140, dur: 60, court: 1 },
  cut: 0,
  by: "UPI",
};

export const codeOf = (b: Booking) => {
  if (b.code) return b.code;
  if (b.id === "bfa" && b.pick.at === 1140 && b.pick.day === 0) return "7K2M";
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let h = hash(b.id + b.pick.day + b.pick.at + b.pick.court) * 97 + b.pick.at * 31;
  let s = "";
  for (let i = 0; i < 4; i++) {
    s += a[h % 32];
    h = Math.floor(h / 32) + i * 7 + 5;
  }
  return s;
};

export const paidOf = (b: Booking) => costOf(b.id, b.pick) + FEE - (b.cut || 0);

export const factsOf = (b: Booking) => ({
  id: b.id,
  name: V[b.id].name,
  area: V[b.id].area,
  unit: V[b.id].courts[b.pick.court].n,
  day: longDay(b.pick.day),
  time: span(b.pick),
  when: longDay(b.pick.day) + ", " + span(b.pick),
  long: lasts(b.pick.dur),
  costN: costOf(b.id, b.pick),
  cost: inr(costOf(b.id, b.pick)),
  paidN: paidOf(b),
  paid: inr(paidOf(b)),
  by: b.by || "UPI",
  code: codeOf(b),
});

export const COMING = [
  {
    id: "sky" as VenueId,
    top: "Fri",
    num: "11",
    name: "Skyline Five",
    time: "9:30 – 10:30 PM",
    place: "Rooftop pitch, Sector 44",
  },
  {
    id: "smh" as VenueId,
    top: "Sun",
    num: "13",
    name: "Smash Hall",
    time: "8:00 – 9:00 AM",
    place: "Court 3, Sushant Lok 1",
  },
];

export const PAST = [
  { id: "kbt" as VenueId, when: "Sat 5 Dec, 7:00 PM", paid: "₹1,770" },
  { id: "smh" as VenueId, when: "Sun 29 Nov, 8:00 AM", paid: "₹470" },
  { id: "sky" as VenueId, when: "Fri 20 Nov, 9:30 PM", paid: "₹1,820" },
  { id: "bfa" as VenueId, when: "Sat 14 Nov, 6:30 PM", paid: "₹1,320" },
];

export const AREAS = [
  {
    city: "Gurugram",
    places: [
      "Sector 43",
      "Sector 29",
      "Sector 44",
      "Sector 52",
      "Sector 53",
      "Sector 56",
      "Sushant Lok 1",
      "DLF Phase 4",
    ],
  },
  { city: "Delhi", places: ["Dwarka", "Saket", "Rohini"] },
  { city: "Noida", places: ["Sector 18", "Sector 62", "Expressway"] },
  { city: "Bengaluru", places: ["Indiranagar", "Koramangala", "HSR"] },
  { city: "Mumbai", places: ["Andheri", "Powai", "Lower Parel"] },
];

export const OFFERS = [
  {
    title: "20% off, up to ₹150",
    text: "Any sport, any venue. Once a month.",
    until: "Until 31 Dec",
    code: "TURF20",
    cut: 150,
  },
  {
    title: "₹100 off before 4 PM",
    text: "Monday to Friday, bookings over ₹500.",
    until: "Until 20 Dec",
    code: "EARLY100",
    cut: 100,
  },
  {
    title: "₹50 off badminton",
    text: "At Smash Hall, any day.",
    until: "Until 15 Dec",
    code: "SMASH50",
    cut: 50,
  },
];

export const PRICE_PINS: { id: VenueId; x: number; y: number }[] = [
  { id: "smh", x: 82, y: 249 },
  { id: "bsl", x: 270, y: 262 },
  { id: "sky", x: 15, y: 340 },
  { id: "bfa", x: 84, y: 388 },
  { id: "kbt", x: 184, y: 490 },
  { id: "glp", x: 282, y: 504 },
];
