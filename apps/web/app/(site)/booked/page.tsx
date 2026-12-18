import Link from "next/link";

import { PLAYERS } from "../data";
import { Nav } from "../nav";
import { Avatar, Icon, Page, Qr, type IconName } from "../ui";

const ACTIONS: { t: string; icon: IconName }[] = [
  { t: "Add to calendar", icon: "calendar" },
  { t: "Directions", icon: "pin" },
  { t: "Download ticket", icon: "download" },
];

const TICKET = [
  ["Date", "Thu 18 Dec"],
  ["Time", "6:00 – 7:00 PM"],
  ["Players", "5"],
  ["Booking", "YK-48213"],
];

export default function BookedPage() {
  return (
    <Page tint>
      <Nav active="bookings" />
      <main className="y-wrap y-wrap--1120 y-booked y-pad-main y-pad-main--top-40">
        <section className="y-booked-head">
          <span className="y-done">
            <Icon name="check" size={34} stroke={2.4} />
          </span>
          <div>
            <h1 className="y-h1">You’re booked</h1>
            <p className="y-muted y-lead">
              ₹1,320 paid with Google Pay. We sent the ticket to arjun@example.com.
            </p>
          </div>
        </section>
        <aside className="y-ticket" aria-label="Ticket">
          <div className="y-ticket-photo">
            <img src="/images/venues/kbt-1.webp" alt="" className="y-cover" />
            <span className="y-ticket-shade" />
            <span className="y-ticket-name">
              <b>Kickback Turf</b>
              <span>Pitch A · Football, 5-a-side</span>
            </span>
          </div>
          <div className="y-ticket-grid">
            {TICKET.map(([k, v]) => (
              <div key={k}>
                <span className="y-muted y-small">{k}</span>
                <b className="y-num">{v}</b>
              </div>
            ))}
          </div>
          <div className="y-ticket-tear" />
          <div className="y-ticket-code">
            <span className="y-qr-box y-qr-box--xl">
              <Qr size={110} label="Ticket QR code" />
            </span>
            <div>
              <span className="y-muted y-small">Gate code</span>
              <b className="y-gate">7K2M</b>
              <span className="y-muted y-small">
                Show this at the gate. Works without internet in the app.
              </span>
            </div>
          </div>
          <div className="y-ticket-note">Free cancellation until 12:00 PM today</div>
        </aside>
        <section className="y-booked-rest">
          <div className="y-booked-actions">
            {ACTIONS.map((a) => (
              <a key={a.t} href="#" className="y-btn y-btn-line y-btn-md">
                <Icon name={a.icon} size={18} />
                {a.t}
              </a>
            ))}
          </div>
          <div className="y-card y-pad y-stack-14">
            <div className="y-row-between">
              <h2 className="y-h3">Collect the split</h2>
              <b className="y-num">₹1,056 to collect</b>
            </div>
            <p className="y-muted y-small">
              Each friend pays ₹264 by UPI. When they pay, their share comes back to your account.
            </p>
            <div>
              {PLAYERS.slice(1).map((p) => (
                <div key={p.initials} className="y-person">
                  <Avatar p={p} size={34} />
                  <b className="y-grow">{p.name}</b>
                  <span className="y-muted y-small">Link not sent</span>
                </div>
              ))}
            </div>
            <Link href="/bookings" className="y-btn y-btn-primary y-btn-block">
              Send payment link on WhatsApp
            </Link>
          </div>
        </section>
      </main>
    </Page>
  );
}
