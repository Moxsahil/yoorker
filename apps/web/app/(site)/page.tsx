import Link from "next/link";

import { AREAS, EVENING, HERE, POPULAR, SPORTS, VENUES, sportImg, sportPage } from "./data";
import { Nav } from "./nav";
import {
  Avatar,
  Footer,
  Icon,
  Page,
  PitchLines,
  Qr,
  SectionHead,
  SlotTile,
  StoreBadges,
  VenueCard,
} from "./ui";

const LISTS = [
  {
    title: "Floodlit and open late",
    sub: "12 turfs open past midnight",
    photo: "/images/venues/kbt-3.webp",
  },
  { title: "Rooftop football", sub: "4 turfs with a view", photo: "/images/venues/sky-1.webp" },
  {
    title: "Courts under ₹600",
    sub: "Badminton and table tennis",
    photo: "/images/venues/smh-1.webp",
  },
  { title: "New this month", sub: "3 venues just joined", photo: "/images/venues/glp-1.webp" },
];

const APP_POINTS = [
  { t: "Gate code even without signal", d: "Your ticket and QR open offline at the venue." },
  { t: "Reminders that collect the split", d: "Friends get a nudge until their share is paid." },
  { t: "Alerts when a slot opens", d: "Save a time and we tell you the moment it frees up." },
];

const BOARD = [
  { court: "Pitch A", state: "Playing", time: "till 7:00 PM" },
  { court: "Pitch B", state: "Next", time: "7:00 PM · paid" },
  { court: "Pitch C", state: "Free", time: "from 6:00 PM" },
  { court: "Court 1", state: "Playing", time: "till 6:30 PM" },
  { court: "Court 2", state: "Free", time: "from 6:00 PM" },
  { court: "Court 3", state: "Next", time: "6:30 PM · walk-in" },
];

const FRIENDS = [
  { initials: "AK", tone: 0 },
  { initials: "RS", tone: 1 },
  { initials: "AD", tone: 2 },
  { initials: "NM", tone: 3 },
  { initials: "VJ", tone: 3 },
];

export default function Landing() {
  return (
    <Page>
      <Nav guest hero />
      <main>
        <section className="y-hero-wrap">
          <div className="y-hero">
            <img
              src="/images/venues/kbt-1.webp"
              alt="Kickback Turf under floodlights at night"
              className="y-cover"
            />
            <div className="y-hero-shade" />
            <Link href="/venue" className="y-hero-card">
              <span className="y-hero-card-top">
                <span>
                  <b>Kickback Turf</b>
                  <span className="y-muted y-small">Sector 52 · Open till 1 AM</span>
                </span>
                <span className="y-price">
                  <b className="y-num">₹1,400</b> /hr
                </span>
              </span>
              <span className="y-hero-card-label">Free tonight</span>
              <span className="y-pills">
                {VENUES[0]!.tonight.map((t) => (
                  <span key={t} className="y-pill">
                    {t}
                  </span>
                ))}
              </span>
            </Link>
            <div className="y-hero-in">
              <span className="y-volt-pill">
                <Icon name="bulb" size={16} stroke={2} />
                Floodlit turfs open till 1 AM
              </span>
              <h1 className="y-display">
                Book a turf
                <br />
                for tonight.
              </h1>
              <p className="y-hero-lead">
                Football, box cricket, badminton and padel near you, in any city. Pick a slot, pay
                or split it, and show your ticket at the gate.
              </p>
              <form id="finder" className="y-finder" action="/explore">
                <button type="button" className="y-finder-field">
                  <span className="y-finder-icon">
                    <img src={sportImg("football")} alt="" />
                  </span>
                  <span>
                    <small>Sport</small>
                    <b>Football</b>
                  </span>
                </button>
                <button type="button" className="y-finder-field">
                  <span className="y-finder-icon">
                    <Icon name="pin" size={18} />
                  </span>
                  <span>
                    <small>Where</small>
                    <b>
                      {HERE.area}, {HERE.city}
                    </b>
                  </span>
                </button>
                <button type="button" className="y-finder-field">
                  <span className="y-finder-icon">
                    <Icon name="clock" size={18} />
                  </span>
                  <span>
                    <small>When</small>
                    <b>Tonight, 6–8 PM</b>
                  </span>
                </button>
                <button type="submit" className="y-btn y-btn-primary">
                  <Icon name="search" />
                  Find turfs
                </button>
              </form>
              <div className="y-popular">
                <span>Popular:</span>
                {POPULAR.map((p) => (
                  <Link key={p} href="/explore" className="y-glass-chip">
                    {p}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="y-wrap y-stack-72 y-top-64">
          <section className="y-section">
            <SectionHead
              title="Pick your sport"
              action={{ label: "All sports", href: sportPage("football") }}
            />
            <div className="y-grid-sports y-rail y-rail--s">
              {SPORTS.map((s) => (
                <Link key={s.id} href={sportPage(s.id)} className="y-sport">
                  <img src={sportImg(s.id)} alt="" />
                  <span>
                    <b>{s.name}</b>
                    <span className="y-muted y-small">{s.venues} venues</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section className="y-section">
            <SectionHead
              title={`Open tonight near ${HERE.area}`}
              sub="Tap a time to book it. Prices are per hour."
              action={{ label: "See all", href: "/explore" }}
            />
            <div className="y-grid y-rail">
              {VENUES.slice(0, 4).map((v) => (
                <VenueCard key={v.id} v={v} />
              ))}
            </div>
          </section>

          <section className="y-section">
            <SectionHead title="Lists we keep for you" />
            <div className="y-grid y-grid--tight y-rail">
              {LISTS.map((c) => (
                <Link key={c.title} href="/explore" className="y-list-card">
                  <img src={c.photo} alt="" className="y-cover" />
                  <span className="y-list-shade" />
                  <span className="y-list-text">
                    <b>{c.title}</b>
                    <span>{c.sub}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <section className="y-pitch-band">
          <PitchLines />
          <div className="y-wrap y-pitch-band-in">
            <div className="y-band-head">
              <h2 className="y-h2-xl">
                From search to <span className="y-nowrap">kick-off</span> in a minute
              </h2>
              <p>The same three steps on the website and in the app.</p>
            </div>
            <div className="y-steps">
              <div className="y-step">
                <div className="y-mini-slots">
                  {EVENING.map((s, i) => (
                    <SlotTile key={s.at} s={s} on={i === 1} />
                  ))}
                </div>
                <div>
                  <h3 className="y-h3">Pick a slot</h3>
                  <p className="y-muted">
                    Every open hour with its real price. Peak hours are marked before you tap.
                  </p>
                </div>
              </div>
              <div className="y-step">
                <div className="y-split-mini">
                  <div className="y-row-between">
                    <div className="y-avatars">
                      {FRIENDS.map((f, i) => (
                        <Avatar key={i} p={f} size={34} />
                      ))}
                    </div>
                    <b className="y-num y-split-each">₹280 each</b>
                  </div>
                  <div>
                    <div className="y-progress">
                      <span style={{ width: "60%" }} />
                    </div>
                    <p className="y-muted y-small">₹840 of ₹1,400 collected · 3 of 5 paid</p>
                  </div>
                </div>
                <div>
                  <h3 className="y-h3">Pay or split it</h3>
                  <p className="y-muted">
                    Pay with UPI, then send friends a link. Their shares come back to you.
                  </p>
                </div>
              </div>
              <div className="y-step">
                <div className="y-ticket-mini">
                  <div>
                    <p>Kickback Turf · Tonight 6 PM</p>
                    <p>Gate code</p>
                    <b>7K2M</b>
                  </div>
                  <span className="y-qr-box">
                    <Qr size={68} label="Ticket QR code" />
                  </span>
                </div>
                <div>
                  <h3 className="y-h3">Show your ticket</h3>
                  <p className="y-muted">
                    The gate code works offline. The staff scan the QR and you’re on the pitch.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="y-wrap y-stack-72 y-pad-80">
          <section className="y-split">
            <div className="y-split-main y-section">
              <SectionHead title="Areas near you" sub="Pick an area to see its turfs and courts." />
              <div className="y-areas">
                {AREAS.map(([name, n]) => (
                  <Link key={name} href="/explore" className="y-area">
                    <span>
                      <b>{name}</b>
                      <span className="y-muted y-small">{n} venues</span>
                    </span>
                    <Icon name="right" size={18} />
                  </Link>
                ))}
              </div>
            </div>
            <Link href="/explore" className="y-map-card">
              <img
                src="/images/map-light.webp"
                alt={`Map of venues around ${HERE.area}`}
                className="y-cover"
              />
              {VENUES.slice(0, 5).map((v, i) => (
                <span
                  key={v.id}
                  className={`y-pin${i === 0 ? " is-on" : ""}`}
                  style={{ left: v.pin.x, top: v.pin.y }}
                >
                  ₹{v.from.toLocaleString("en-IN")}
                </span>
              ))}
              <span className="y-btn y-btn-ink y-btn-md y-map-open">Open the map</span>
            </Link>
          </section>

          <section className="y-app-band">
            <div className="y-app-text">
              <h2 className="y-h2-xl">Your ticket lives in the app</h2>
              <div className="y-checks">
                {APP_POINTS.map((a) => (
                  <div key={a.t} className="y-check">
                    <span className="y-check-icon">
                      <Icon name="check" stroke={2.2} />
                    </span>
                    <span>
                      <b>{a.t}</b>
                      <span className="y-muted">{a.d}</span>
                    </span>
                  </div>
                ))}
              </div>
              <div className="y-get-app">
                <span className="y-qr-box y-qr-box--lg">
                  <Qr size={76} seed={41} label="QR code to get the app" />
                </span>
                <span className="y-muted">
                  Scan with your phone camera to get Yoorker for iPhone or Android.
                </span>
              </div>
              <StoreBadges />
            </div>
            <div className="y-phones">
              <div className="y-phone y-phone--back">
                <img src="/images/app-explore.jpg" alt="Explore map in the Yoorker app" />
              </div>
              <div className="y-phone y-phone--front">
                <img src="/images/app-home.jpg" alt="Home screen of the Yoorker app" />
              </div>
            </div>
          </section>

          <section className="y-owner-band">
            <div className="y-owner-text">
              <h2 className="y-h2-xl">Own a turf or court?</h2>
              <p>
                Take online bookings, walk-ins and phone bookings in one place, and check players in
                at the gate. Players nearby find you here.
              </p>
              <div className="y-row-wrap">
                <Link href="/for-venues" className="y-btn y-btn-volt">
                  List your venue
                </Link>
                <Link href="/for-venues" className="y-btn y-btn-ghost-dark">
                  See how it works
                </Link>
              </div>
            </div>
            <div className="y-board">
              {BOARD.map((b) => (
                <div key={b.court} className="y-board-tile">
                  <span className="y-board-court">{b.court}</span>
                  <span className={`y-board-state is-${b.state.toLowerCase()}`}>{b.state}</span>
                  <span className="y-num">{b.time}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </Page>
  );
}
