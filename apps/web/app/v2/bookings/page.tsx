import Link from "next/link";

import { VENUES } from "../data";
import { Nav } from "../nav";
import { Icon, Page } from "../ui";

const PAST = [
  { v: VENUES[1]!, when: "Sun 14 Dec · 8:00 PM · Football", state: "Played", tone: "ok" },
  {
    v: VENUES[5]!,
    when: "Wed 10 Dec · 7:00 PM · Box cricket",
    state: "Cancelled · refunded",
    tone: "",
  },
  { v: VENUES[2]!, when: "Sat 6 Dec · 9:00 AM · Padel", state: "No-show", tone: "danger" },
  { v: VENUES[3]!, when: "Tue 2 Dec · 7:00 PM · Badminton", state: "Played", tone: "ok" },
];

const STATS = [
  ["4", "games"],
  ["5h", "on court"],
  ["₹2,980", "your share"],
  ["₹3,560", "paid back by friends"],
];

export default function BookingsPage() {
  return (
    <Page tint>
      <Nav active="bookings" />
      <main className="y-wrap y-wrap--1200 y-stack-24 y-pad-main">
        <div className="y-head y-head--center">
          <h1 className="y-h1">Bookings</h1>
          <div className="y-row y-gap-10">
            <div className="y-seg" role="tablist" aria-label="Bookings">
              <button type="button" role="tab" aria-selected="true" className="is-on">
                Upcoming · 2
              </button>
              <button type="button" role="tab" aria-selected="false">
                Past
              </button>
            </div>
            <button type="button" className="y-ibtn" aria-label="Calendar view">
              <Icon name="calendar" />
            </button>
          </div>
        </div>
        <div className="y-split y-split--24">
          <div className="y-split-wide y-stack-16">
            <section className="y-card y-upcoming">
              <Link href="/v2/booked" className="y-upcoming-map">
                <img src="/v2/map-light.webp" alt="Map of Kickback Turf" className="y-cover" />
                <span className="y-drop-pin" />
              </Link>
              <div className="y-upcoming-body">
                <div className="y-row-between y-align-start">
                  <div>
                    <b className="y-h3">Kickback Turf</b>
                    <p className="y-muted">Pitch A · Tonight · 6:00 – 7:00 PM · Football</p>
                  </div>
                  <span className="y-badge y-badge--ok">Confirmed</span>
                </div>
                <div>
                  <div className="y-progress">
                    <span style={{ width: "60%" }} />
                  </div>
                  <p className="y-muted y-small y-top-6">₹792 of ₹1,320 collected · 3 of 5 paid</p>
                </div>
                <div className="y-row-wrap y-gap-8">
                  <Link href="/v2/booked" className="y-btn y-btn-tonal y-btn-sm">
                    Ticket
                  </Link>
                  <Link href="/v2/venue" className="y-btn y-btn-tonal y-btn-sm">
                    Directions
                  </Link>
                  <Link href="/v2/booked" className="y-btn y-btn-tonal y-btn-sm">
                    Invite
                  </Link>
                  <button type="button" className="y-btn y-btn-danger-text y-btn-sm y-push">
                    Cancel
                  </button>
                </div>
              </div>
            </section>
            <section className="y-card y-pad-22 y-stack-14">
              <div className="y-pending">
                <img src="/v2/venues/smh-1.webp" alt="" className="y-thumb-72" />
                <div>
                  <b className="y-h3">Smash Hall</b>
                  <p className="y-muted">Court 2 · Sat 20 Dec · 7:00 – 8:00 AM · Badminton</p>
                </div>
                <span className="y-badge y-badge--warn">Payment pending</span>
              </div>
              <div className="y-banner y-banner--warn">
                <Icon name="alert" stroke={2} />
                <b className="y-grow">Pay ₹500 by 9:00 PM today to keep this court.</b>
                <Link href="/v2/checkout" className="y-btn y-btn-primary y-btn-sm">
                  Pay ₹500
                </Link>
              </div>
            </section>
            <h2 className="y-h3 y-top-16">Earlier this month</h2>
            <section className="y-card y-pad-x-22">
              {PAST.map((p) => (
                <div key={p.v.id + p.when} className="y-past">
                  <img src={p.v.photo} alt="" />
                  <div>
                    <b>{p.v.name}</b>
                    <span className="y-muted y-small">{p.when}</span>
                  </div>
                  <span className={`y-badge y-badge--sm${p.tone ? ` y-badge--${p.tone}` : ""}`}>
                    {p.state}
                  </span>
                  <Link href="/v2/venue" className="y-btn y-btn-tonal y-btn-sm">
                    Book again
                  </Link>
                </div>
              ))}
            </section>
          </div>
          <aside className="y-split-side y-stack-16">
            <div className="y-month">
              <b>December so far</b>
              <div className="y-month-grid">
                {STATS.map(([v, k]) => (
                  <div key={k}>
                    <b className="y-num">{v}</b>
                    <span>{k}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="y-card y-pad-22 y-stack-8">
              <b>Refunds</b>
              <span className="y-muted y-small">
                ₹1,420 for Backfoot Arena is back with your bank since Wed 10 Dec.
              </span>
              <Link href="/v2/profile" className="y-link y-small">
                All refunds
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </Page>
  );
}
