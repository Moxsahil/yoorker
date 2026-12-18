import Link from "next/link";

import { SPORTS, sportImg } from "../data";
import { Nav } from "../nav";
import { Footer, Page, PitchLines, TimePills } from "../ui";

const FACTS = [
  { v: "₹1,000 – 2,000", k: "per hour, most turfs" },
  { v: "5- and 7-a-side", k: "pitch sizes" },
  { v: "Till 1 AM", k: "latest floodlit slot" },
];

const AREAS = [
  "All areas",
  "Sector 29",
  "Golf Course Road",
  "Sector 52",
  "Sohna Road",
  "DLF Phase 4",
  "Sector 44",
];

const LIST = [
  {
    name: "Kickback Turf",
    meta: "Sector 52 · 2.4 km · 3 pitches",
    price: "₹1,400",
    photo: "/v2/venues/kbt-1.webp",
    facts: ["Floodlit till 1 AM", "Parking for 20 cars", "Changing rooms"],
    slots: ["6:00 PM", "7:00 PM", "9:00 PM"],
  },
  {
    name: "Skyline Five",
    meta: "Sector 44 · 1.2 km · rooftop, 1 pitch",
    price: "₹1,200",
    photo: "/v2/venues/sky-1.webp",
    facts: ["Rooftop", "Floodlit", "Balls and bibs"],
    slots: ["6:00 PM", "7:00 PM"],
  },
  {
    name: "Goalpost Arena",
    meta: "Golf Course Road · 3.8 km · 2 pitches",
    price: "₹1,600",
    photo: "/v2/venues/kbt-4.webp",
    facts: ["7-a-side", "Floodlit", "Café"],
    slots: ["8:00 PM", "10:00 PM"],
  },
  {
    name: "Corner Flag",
    meta: "Sohna Road · 6.1 km · 2 pitches",
    price: "₹1,000",
    photo: "/v2/venues/kbt-3.webp",
    facts: ["Cheapest after 10 PM", "Parking"],
    slots: ["6:00 PM", "10:00 PM", "11:00 PM"],
  },
  {
    name: "Backfoot Arena",
    meta: "Sector 43 · 1.9 km · football and box cricket",
    price: "₹1,200",
    photo: "/v2/venues/bfa-1.webp",
    facts: ["Nets for cricket", "Floodlit"],
    slots: ["Tomorrow 6 PM"],
    full: true,
  },
];

const PRICES = [
  { k: "Morning", v: "₹1,000", w: "50%", peak: false },
  { k: "Afternoon", v: "₹1,100", w: "55%", peak: false },
  { k: "Evening", v: "₹1,800", w: "90%", peak: true },
  { k: "Late night", v: "₹1,200", w: "60%", peak: false },
];

const FAQ = [
  {
    q: "How many players fit a 5-a-side turf?",
    a: "Ten on the pitch, usually twelve with rolling subs.",
  },
  {
    q: "Can I cancel?",
    a: "Free until 6 hours before kick-off at most turfs. Each venue page shows its rule.",
  },
  {
    q: "Do I need my own ball?",
    a: "Most turfs lend balls and bibs. The venue page lists what they provide.",
  },
];

export default function FootballPage() {
  return (
    <Page>
      <Nav guest active="sports" />
      <section className="y-sport-hero">
        <PitchLines />
        <div className="y-wrap y-sport-hero-in">
          <div className="y-sport-hero-text">
            <nav aria-label="Breadcrumb" className="y-crumbs y-crumbs--light">
              <Link href="/v2">Gurugram</Link> › <span>Football</span>
            </nav>
            <h1 className="y-display y-display--md">Football turfs in Gurugram</h1>
            <p className="y-hero-lead">
              14 turfs for 5-a-side and 7-a-side, most of them floodlit and open late. Book an hour
              and split it with your team.
            </p>
            <div className="y-row-wrap">
              {FACTS.map((f) => (
                <div key={f.k} className="y-fact-glass">
                  <b className="y-num">{f.v}</b>
                  <span>{f.k}</span>
                </div>
              ))}
            </div>
          </div>
          <img src={sportImg("football")} alt="" className="y-sport-hero-ball" />
        </div>
      </section>

      <main className="y-wrap y-stack-28 y-pad-main">
        <div className="y-chips">
          {AREAS.map((a, i) => (
            <button key={a} type="button" className={`y-chip${i === 0 ? " is-on" : ""}`}>
              {a}
            </button>
          ))}
        </div>
        <div className="y-split y-split--40">
          <section className="y-split-wide">
            {LIST.map((v) => (
              <div key={v.name} className="y-rank">
                <Link href="/v2/venue" className="y-rank-photo">
                  <img src={v.photo} alt={v.name} className="y-cover" />
                </Link>
                <div className="y-rank-text">
                  <div className="y-row-between">
                    <Link href="/v2/venue" className="y-rank-name">
                      {v.name}
                    </Link>
                    <span className="y-price">
                      From <b className="y-num">{v.price}</b> /hr
                    </span>
                  </div>
                  <span className="y-muted y-small">{v.meta}</span>
                  <div className="y-dotlist">
                    {v.facts.map((f) => (
                      <span key={f}>{f}</span>
                    ))}
                  </div>
                  <div className="y-row-wrap y-gap-6">
                    <span className="y-muted y-small">
                      {"full" in v ? "Full tonight, next free" : "Tonight"}
                    </span>
                    <TimePills times={v.slots} />
                  </div>
                </div>
              </div>
            ))}
            <Link href="/v2/explore" className="y-btn y-btn-outline y-btn-md y-top-20">
              Show all 14 on the map
            </Link>
          </section>
          <aside className="y-split-side y-stack-20">
            <div className="y-card y-pad y-stack-14">
              <div>
                <h2 className="y-h3">Evenings cost more</h2>
                <p className="y-muted y-small">Typical price for one hour, 5-a-side</p>
              </div>
              {PRICES.map((p) => (
                <div key={p.k} className="y-bar-row">
                  <span className="y-muted">{p.k}</span>
                  <span className="y-bar">
                    <span className={p.peak ? "is-peak" : ""} style={{ width: p.w }} />
                  </span>
                  <b className="y-num">{p.v}</b>
                </div>
              ))}
              <p className="y-muted y-small">Peak is 6–10 PM on weekdays and all weekend.</p>
            </div>
            <div className="y-card y-card--tint y-pad">
              <h2 className="y-h3">Good to know</h2>
              {FAQ.map((f) => (
                <div key={f.q} className="y-qa">
                  <b>{f.q}</b>
                  <span className="y-muted">{f.a}</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
        <section className="y-section y-gap-14">
          <h2 className="y-h2">Other sports in Gurugram</h2>
          <div className="y-chips">
            {SPORTS.filter((s) => s.id !== "football").map((s) => (
              <Link key={s.id} href="/v2/explore" className="y-chip y-chip--img">
                <img src={sportImg(s.id)} alt="" />
                {s.name}
                <span className="y-muted">{s.venues}</span>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </Page>
  );
}
