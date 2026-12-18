import Link from "next/link";

import { PLAYERS, TONIGHT_ROWS, VENUES } from "../data";
import { Nav } from "../nav";
import { Avatar, Footer, Icon, Page, SectionHead, SlotTile } from "../ui";

const AGAIN = [
  { v: VENUES[1]!, when: "Played Sun 14 Dec · 8:00 PM · Football" },
  { v: VENUES[2]!, when: "Played Sat 6 Dec · 9:00 AM · Padel" },
  { v: VENUES[3]!, when: "Played Tue 2 Dec · 7:00 PM · Badminton" },
];

const PLAN = [
  { v: "Arrive by 5:50 PM", k: "The slot ends at 7 sharp" },
  { v: "12 min drive", k: "From Sector 29" },
  { v: "Half refund", k: "If you cancel before 4 PM" },
];

const SAVED = [
  { name: "Kickback Turf", area: "Sector 52", photo: "/v2/venues/kbt-3.webp" },
  { name: "Baseline Courts", area: "DLF Phase 4", photo: "/v2/venues/bsl-1.webp" },
  { name: "Backfoot Arena", area: "Sector 43", photo: "/v2/venues/bfa-1.webp" },
];

export default function HomeSignedIn() {
  return (
    <Page>
      <Nav />
      <main className="y-wrap y-stack-56 y-pad-main">
        <section className="y-section">
          <div>
            <p className="y-muted">Good evening, Arjun</p>
            <h1 className="y-h1">You play tonight at 6</h1>
          </div>
          <div className="y-split y-split--20">
            <div className="y-next">
              <svg
                className="y-pitchlines"
                viewBox="0 0 600 300"
                preserveAspectRatio="none"
                fill="none"
                stroke="#ffffff"
                strokeWidth={2}
                aria-hidden="true"
              >
                <rect x="16" y="16" width="568" height="268" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="y-next-top">
                <div className="y-date-tile">
                  <span>DEC</span>
                  <b>18</b>
                </div>
                <div>
                  <p className="y-next-title">Kickback Turf</p>
                  <p className="y-next-meta">Pitch A · 6:00 – 7:00 PM · Football, 5-a-side</p>
                </div>
              </div>
              <div className="y-row-wrap">
                <span className="y-volt-pill">
                  <Icon name="clock" size={16} stroke={2} />
                  Starts in 3h 20m
                </span>
                <span className="y-glass-tag">
                  Gate code <b>7K2M</b>
                </span>
              </div>
              <div className="y-next-plan">
                {PLAN.map((p) => (
                  <div key={p.v} className="y-fact-glass">
                    <b>{p.v}</b>
                    <span>{p.k}</span>
                  </div>
                ))}
              </div>
              <div className="y-next-actions">
                <Link href="/v2/booked" className="y-btn y-btn-white y-btn-md">
                  Show ticket
                </Link>
                <Link href="/v2/venue" className="y-btn y-btn-ghost-dark y-btn-md">
                  Directions
                </Link>
                <Link href="/v2/booked" className="y-btn y-btn-ghost-dark y-btn-md">
                  Invite
                </Link>
              </div>
            </div>
            <div className="y-card y-pad y-split-card">
              <div className="y-row-between">
                <h2 className="y-h3">Split for tonight</h2>
                <span className="y-muted y-small">₹264 each</span>
              </div>
              <div>
                <div className="y-progress">
                  <span style={{ width: "60%" }} />
                </div>
                <p className="y-muted y-small y-top-8">
                  <b className="y-ink">₹792 of ₹1,320</b> collected · 3 of 5 paid
                </p>
              </div>
              <div>
                {PLAYERS.map((p) => (
                  <div key={p.initials} className="y-person">
                    <Avatar p={p} />
                    <b className="y-grow">{p.name}</b>
                    {p.paid ? (
                      <span className="y-badge y-badge--ok">Paid</span>
                    ) : (
                      <button type="button" className="y-btn y-btn-tonal y-btn-xs">
                        Remind
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="y-section y-gap-12">
          <div className="y-head">
            <div>
              <h2 className="y-h2">Open tonight near you</h2>
              <p className="y-muted y-sub">Pick a time to book. Prices are per hour.</p>
            </div>
            <div className="y-seg" role="tablist" aria-label="Day">
              <button type="button" className="is-on" role="tab" aria-selected="true">
                Tonight
              </button>
              <button type="button" role="tab" aria-selected="false">
                Tomorrow
              </button>
              <button type="button" role="tab" aria-selected="false">
                Sat 20
              </button>
            </div>
          </div>
          {TONIGHT_ROWS.map(({ venue, slots }) => (
            <div key={venue.id} className="y-tonight">
              <Link href="/v2/venue" className="y-tonight-venue">
                <img src={venue.photo} alt="" />
                <span>
                  <b>{venue.name}</b>
                  <span className="y-muted y-small">
                    {venue.sports.split(",")[0]} · {venue.area} · {venue.km}
                  </span>
                </span>
              </Link>
              <div className="y-tonight-slots">
                {slots.map((s) => (
                  <SlotTile key={s.at} s={s} href="/v2/checkout" />
                ))}
              </div>
            </div>
          ))}
        </section>

        <section className="y-split y-split--32">
          <div className="y-split-half y-section y-gap-16">
            <h2 className="y-h2">Book again</h2>
            {AGAIN.map(({ v, when }) => (
              <div key={v.id} className="y-again">
                <img src={v.photo} alt="" />
                <span className="y-grow">
                  <b>{v.name}</b>
                  <span className="y-muted y-small">{when}</span>
                </span>
                <Link href="/v2/venue" className="y-btn y-btn-tonal y-btn-sm">
                  Book again
                </Link>
              </div>
            ))}
          </div>
          <div className="y-split-half y-section y-gap-16">
            <SectionHead title="Saved" action={{ label: "All saved", href: "/v2/profile" }} />
            <div className="y-saved">
              {SAVED.map((s) => (
                <Link key={s.name} href="/v2/venue" className="y-saved-item">
                  <span className="y-saved-photo">
                    <img src={s.photo} alt="" className="y-cover" />
                    <span className="y-saved-heart" aria-hidden="true">
                      <Icon name="heart" size={16} />
                    </span>
                  </span>
                  <b>{s.name}</b>
                  <span className="y-muted y-small">{s.area}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </Page>
  );
}
