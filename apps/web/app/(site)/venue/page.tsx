import Link from "next/link";

import { Nav } from "../nav";
import { Facts, Footer, Icon, Page, Star } from "../ui";
import { BookingCard } from "./booking-card";

const PITCHES = [
  { n: "Pitch A", d: "5-a-side · Astro · Floodlit", price: "₹1,400" },
  { n: "Pitch B", d: "7-a-side · Astro · Floodlit", price: "₹2,200" },
  { n: "Pitch C", d: "Box cricket · Nets", price: "₹1,200" },
];

const FACILITIES: [string, boolean][] = [
  ["Floodlights till 1 AM", true],
  ["Changing rooms with showers", true],
  ["Drinking water", true],
  ["First aid kit", true],
  ["Free parking, 20 cars", true],
  ["Café", false],
];

const HOURS = [
  ["Today, Thursday", "6:00 AM – 1:00 AM"],
  ["Friday", "6:00 AM – 1:00 AM"],
  ["Saturday", "5:00 AM – 2:00 AM"],
  ["Sunday", "5:00 AM – 2:00 AM"],
];

const RULES = [
  {
    t: "Turf shoes or flat trainers only",
    why: "Studs tear the astro and the next team pays for it.",
  },
  {
    t: "Arrive 10 minutes early",
    why: "The slot ends on time, so a late start shortens your game.",
  },
  { t: "No smoking on the pitch side", why: "The seating is next to the kids’ coaching area." },
];

const REVIEWS = [
  {
    i: "RS",
    n: "Rohan S",
    when: "Played Dec 2026",
    t: "Lights are bright even at the corners. Pitch A drains fast after rain.",
  },
  {
    i: "AD",
    n: "Aditi D",
    when: "Played Nov 2026",
    t: "Staff had bibs ready. Parking was easy at 9 PM.",
  },
  {
    i: "VJ",
    n: "Varun J",
    when: "Played Nov 2026",
    t: "Good surface. Changing rooms could be cleaner on weekends.",
  },
];

export default function VenuePage() {
  return (
    <Page>
      <Nav />
      <main className="y-wrap y-stack-24 y-pad-main y-pad-main--top-20">
        <nav aria-label="Breadcrumb" className="y-crumbs">
          <Link href="/">Gurugram</Link> › <Link href="/explore">Sector 52</Link> ›{" "}
          <span className="y-ink">Kickback Turf</span>
        </nav>
        <div className="y-head">
          <div>
            <h1 className="y-h1">Kickback Turf</h1>
            <p className="y-muted y-lead">Football, box cricket · Sector 52 · 2.4 km from you</p>
          </div>
          <div className="y-row-wrap">
            <button type="button" className="y-btn y-btn-line y-btn-md">
              <Icon name="share" size={18} />
              Share
            </button>
            <button type="button" className="y-btn y-btn-line y-btn-md">
              <Icon name="heart" size={18} />
              Save
            </button>
          </div>
        </div>
        <div className="y-mosaic">
          <img
            src="/images/venues/kbt-1.webp"
            alt="Pitch A under floodlights"
            className="y-mosaic-a"
          />
          <img src="/images/venues/kbt-2.webp" alt="Pitch B" className="y-mosaic-b" />
          <img src="/images/venues/kbt-3.webp" alt="Goalmouth" />
          <div className="y-mosaic-last">
            <img src="/images/venues/kbt-4.webp" alt="Seating by the pitch" />
            <button type="button" className="y-btn y-btn-white y-btn-xs">
              Show all 12 photos
            </button>
          </div>
        </div>

        <div className="y-venue">
          <div className="y-venue-main">
            <div className="y-row-wrap y-gap-8">
              <span className="y-badge y-badge--ok">Open till 1 AM</span>
              <span className="y-badge">Instant booking</span>
              <a href="#reviews" className="y-rating">
                <Star />
                <b>4.6</b>
                <span className="y-muted y-underline">208 reviews</span>
              </a>
            </div>
            <Facts
              items={[
                { t: "Floodlit", s: "LED, till 1 AM", icon: "bulb" },
                { t: "Parking", s: "Free, 20 cars", icon: "car" },
                { t: "Changing room", s: "With showers", icon: "shower" },
                { t: "Balls and bibs", s: "On request", icon: "ball" },
              ]}
            />
            <nav aria-label="Venue sections" className="y-tabs">
              <a href="#" className="is-on">
                Book
              </a>
              <a href="#about">About</a>
              <a href="#rules">Rules</a>
              <a href="#location">Location</a>
              <a href="#reviews">Reviews</a>
            </nav>

            <section id="about" className="y-section y-gap-16">
              <h2 className="y-h2">Pitches</h2>
              <div className="y-pitches">
                {PITCHES.map((p) => (
                  <div key={p.n} className="y-card y-pad-16">
                    <b>{p.n}</b>
                    <p className="y-muted y-small">{p.d}</p>
                    <p className="y-top-8">
                      <b className="y-num">{p.price}</b> /hr
                    </p>
                  </div>
                ))}
              </div>
              <div className="y-split y-split--32">
                <div className="y-split-half">
                  <h3 className="y-h4">Facilities</h3>
                  <ul className="y-facs">
                    {FACILITIES.map(([t, ok]) => (
                      <li key={t} className={ok ? "y-fac" : "y-fac is-off"}>
                        <Icon name={ok ? "check" : "x"} size={18} stroke={2} />
                        <span className="y-grow">{t}</span>
                        {!ok && <span className="y-small">Not available</span>}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="y-split-half">
                  <h3 className="y-h4">Hours</h3>
                  {HOURS.map(([d, t], i) => (
                    <div key={d} className={`y-hours${i === 0 ? " is-today" : ""}`}>
                      <span>{d}</span>
                      <span className="y-num">{t}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section id="rules" className="y-section y-gap-14">
              <h2 className="y-h2">Cancelling</h2>
              <div className="y-cancel-bar" aria-hidden="true">
                <span className="is-full" />
                <span className="is-half" />
                <span className="is-none" />
              </div>
              <ul className="y-cancel-legend">
                <li>
                  <span className="y-key is-full" />
                  <span>
                    <b>Full refund</b> until 12:00 PM
                  </span>
                </li>
                <li>
                  <span className="y-key is-half" />
                  <span>
                    <b>Half refund</b> until 4:00 PM
                  </span>
                </li>
                <li>
                  <span className="y-key is-none" />
                  <span>
                    <b>No refund</b> from 4:00 PM to kick-off at 6
                  </span>
                </li>
              </ul>
              <h3 className="y-h4 y-top-8">House rules</h3>
              {RULES.map((r) => (
                <div key={r.t} className="y-rule">
                  <b>{r.t}</b>
                  <span className="y-muted y-small">{r.why}</span>
                </div>
              ))}
            </section>

            <section id="location" className="y-split y-split--20">
              <div className="y-loc-map">
                <img src="/images/map-light.webp" alt="Map of Kickback Turf" className="y-cover" />
                <span className="y-drop-pin" />
              </div>
              <div className="y-split-half y-stack-10">
                <h2 className="y-h2">Getting there</h2>
                <p>Plot 14, Sector 52, Gurugram 122003</p>
                <p className="y-muted y-small">
                  12 min by car from Sector 29 · 8 min walk from Sector 53–54 metro
                </p>
                <p className="y-muted y-small">
                  Enter from the service lane behind the petrol pump.
                </p>
                <div className="y-row-wrap">
                  <a href="#" className="y-btn y-btn-tonal y-btn-md">
                    Directions
                  </a>
                  <a href="#" className="y-btn y-btn-tonal y-btn-md">
                    Call
                  </a>
                </div>
              </div>
            </section>

            <section id="reviews" className="y-section y-gap-14">
              <h2 className="y-h2">4.6 from 208 reviews</h2>
              <div className="y-reviews">
                {REVIEWS.map((r) => (
                  <div key={r.n} className="y-card y-pad-16 y-stack-8">
                    <div className="y-row y-gap-10">
                      <span className="y-avatar y-tone-3">{r.i}</span>
                      <span className="y-who">
                        <b className="y-small">{r.n}</b>
                        <span className="y-muted y-xs">{r.when}</span>
                      </span>
                    </div>
                    <p className="y-small">{r.t}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <BookingCard />
        </div>
      </main>
      <Footer />
    </Page>
  );
}
