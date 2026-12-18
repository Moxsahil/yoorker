import { Nav } from "../nav";
import { Footer, Icon, Page, type IconName } from "../ui";

const BOARD = [
  { court: "Pitch A", state: "Playing", who: "Rohan S", time: "till 6:00 PM" },
  { court: "Pitch B", state: "Next", who: "Corporate league", time: "6:00 PM" },
  { court: "Pitch C", state: "Free", who: "Open", time: "from 5:45 PM" },
];

const NEXT = [
  { t: "6:00 PM", who: "Arjun K · 5 players", pitch: "Pitch A", tag: "Paid" },
  { t: "6:00 PM", who: "Corporate league", pitch: "Pitch B", tag: "Paid" },
  { t: "6:30 PM", who: "Walk-in", pitch: "Pitch C", tag: "Walk-in" },
  { t: "7:00 PM", who: "Phone booking · Neha", pitch: "Pitch A", tag: "Phone" },
];

const FEATURES: { t: string; d: string; icon: IconName }[] = [
  {
    t: "Online bookings, paid upfront",
    d: "Players book open hours and pay by UPI, so no-shows cost them, not you.",
    icon: "calendar",
  },
  {
    t: "Walk-ins and phone bookings",
    d: "Add them at the desk in seconds. They land on the same calendar as online bookings.",
    icon: "phone",
  },
  {
    t: "Check-in at the gate",
    d: "Staff type the four-letter gate code or scan the QR. Paid walk-ins check in when you save them.",
    icon: "qr",
  },
  {
    t: "A live board of every court",
    d: "Playing, next and free at a glance, updated as players check in.",
    icon: "board",
  },
  {
    t: "Your prices, your rules",
    d: "Peak and off-peak prices, cancellation windows and house rules, set per pitch.",
    icon: "tag",
  },
  {
    t: "Bookings overview",
    d: "Today and this week in one view: what is booked, what is paid and what is still open.",
    icon: "chart",
  },
];

const STEPS = [
  { t: "Add your pitches", d: "Sizes, surfaces and photos, with a price for each hour." },
  { t: "Set hours and rules", d: "When you open, peak hours and how cancelling works." },
  { t: "Go live", d: "Players in Gurugram can find and book you the same day." },
];

const FAQ = [
  {
    q: "Do I need new hardware?",
    a: "No. The dashboard runs in a browser on the desk computer or a phone.",
  },
  {
    q: "Can I block slots for regulars?",
    a: "Yes. Block or book any slot yourself and it disappears for players.",
  },
  {
    q: "Who handles refunds?",
    a: "Refunds follow the cancellation rule you set and go back automatically.",
  },
];

export default function ForVenuesPage() {
  return (
    <Page>
      <Nav guest active="venues" />
      <section className="y-dark-hero">
        <div className="y-wrap y-split y-split--48 y-dark-hero-in">
          <div className="y-split-half y-stack-18">
            <span className="y-volt-pill">For turf and court owners</span>
            <h1 className="y-display y-display--md">
              Fill your evenings. Run your venue from one screen.
            </h1>
            <p className="y-dark-lead">
              Online bookings, walk-ins and phone bookings in one calendar. Players pay before they
              arrive and check in at the gate with a code.
            </p>
            <div className="y-row-wrap">
              <a href="#join" className="y-btn y-btn-volt">
                List your venue
              </a>
              <a href="#how" className="y-btn y-btn-ghost-dark">
                See the dashboard
              </a>
            </div>
          </div>
          <div className="y-split-half y-live">
            <div className="y-row-between">
              <b>Live board · Kickback Turf</b>
              <span className="y-live-time">
                <span className="y-live-dot" />
                Thu 18 Dec · 5:42 PM
              </span>
            </div>
            <div className="y-live-courts">
              {BOARD.map((b) => (
                <div key={b.court} className="y-board-tile y-board-tile--raised">
                  <span className="y-board-court">{b.court}</span>
                  <span className={`y-board-state is-${b.state.toLowerCase()}`}>{b.state}</span>
                  <b>{b.who}</b>
                  <span className="y-num y-board-court">{b.time}</span>
                </div>
              ))}
            </div>
            <div className="y-live-list">
              {NEXT.map((n) => (
                <div key={n.t + n.who} className="y-live-row">
                  <b className="y-num">{n.t}</b>
                  <span className="y-grow">{n.who}</span>
                  <span className="y-board-court">{n.pitch}</span>
                  <span className={`y-live-tag is-${n.tag.toLowerCase().replace("-", "")}`}>
                    {n.tag}
                  </span>
                </div>
              ))}
            </div>
            <p className="y-live-sample">Sample data</p>
          </div>
        </div>
      </section>

      <main className="y-wrap y-stack-80 y-pad-80">
        <section id="how" className="y-section y-gap-24">
          <h2 className="y-h2-xl y-max-20">Everything the front desk does, in one place</h2>
          <div className="y-grid y-grid--16 y-grid--340">
            {FEATURES.map((f) => (
              <div key={f.t} className="y-card y-pad y-stack-12">
                <span className="y-fact-icon y-fact-icon--lg">
                  <Icon name={f.icon} size={22} />
                </span>
                <b className="y-h3">{f.t}</b>
                <span className="y-muted">{f.d}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="y-pitch-card">
          <h2 className="y-h2-xl">Live in three steps</h2>
          <div className="y-grid y-grid--20 y-grid--260">
            {STEPS.map((s, i) => (
              <div key={s.t} className="y-step-glass">
                <span className="y-step-num">{i + 1}</span>
                <b className="y-h3">{s.t}</b>
                <span>{s.d}</span>
              </div>
            ))}
          </div>
        </section>

        <section id="join" className="y-split y-split--40">
          <div className="y-split-half y-stack-16">
            <h2 className="y-h2-xl">What it costs</h2>
            <div className="y-card y-pad y-stack-10">
              <b className="y-price-big">[YOUR COMMISSION] per online booking</b>
              <span className="y-muted">
                No monthly fee. Walk-ins and phone bookings you add yourself are free.
              </span>
              <span className="y-muted">Payouts to your bank account [PAYOUT SCHEDULE].</span>
            </div>
            {FAQ.map((f) => (
              <div key={f.q} className="y-qa">
                <b>{f.q}</b>
                <span className="y-muted y-small">{f.a}</span>
              </div>
            ))}
          </div>
          <form className="y-split-half y-lead-form">
            <h2 className="y-h2 y-h2--800">List your venue</h2>
            <p className="y-muted">Tell us a little and we’ll call you within a day.</p>
            <div className="y-fields">
              {[
                ["Your name", "Full name"],
                ["Venue name", "e.g. Kickback Turf"],
                ["Area", "e.g. Sector 52"],
                ["Mobile", "+91"],
              ].map(([k, p]) => (
                <label key={k} className="y-field">
                  <span className="y-label">{k}</span>
                  <span className="y-input">
                    <input placeholder={p} />
                  </span>
                </label>
              ))}
            </div>
            <div className="y-chips">
              {["Football", "Box cricket", "Badminton", "Padel", "Pickleball"].map((s, i) => (
                <button
                  key={s}
                  type="button"
                  className={`y-pick${i < 2 ? " is-on" : ""}`}
                  aria-pressed={i < 2}
                >
                  {s}
                </button>
              ))}
            </div>
            <button type="button" className="y-btn y-btn-primary y-btn-block">
              Send
            </button>
          </form>
        </section>
      </main>
      <Footer />
    </Page>
  );
}
