import { HERE, SPORTS, sportImg } from "../data";
import { Nav } from "../nav";
import { Icon, Page } from "../ui";

const MENU: [string, string][] = [
  ["Personal details", ""],
  ["Payment methods", "UPI"],
  ["Saved venues", "3"],
  ["Players you invite", "8"],
  ["Refunds", "1"],
  ["Notifications", ""],
  ["Appearance", "System"],
  ["Help", ""],
];

const FIELDS = [
  { k: "Full name", v: "Arjun Kapoor" },
  { k: "Email", v: "arjun@example.com", ok: true },
  { k: "Mobile", v: "+91 98xxx xx210", ok: true },
  { k: "Home area", v: `${HERE.area}, ${HERE.city}` },
];

const PLAYS = new Set(["football", "cricket", "padel"]);

const TOGGLES = [
  { t: "Booking reminders", s: "2 hours before kick-off, by WhatsApp and push", on: true },
  { t: "Slot alerts", s: "When a saved time frees up at your venues", on: true },
  { t: "Offers", s: "Coupons and new venues near you", on: false },
];

export default function ProfilePage() {
  return (
    <Page tint>
      <Nav />
      <main className="y-wrap y-wrap--1200 y-split y-split--28 y-pad-main">
        <aside className="y-split-side y-side-300 y-stack-16">
          <div className="y-card y-pad-22 y-me-card">
            <span className="y-avatar y-tone-0 y-avatar--xl">AK</span>
            <div>
              <b className="y-h3">Arjun Kapoor</b>
              <p className="y-muted y-small">{HERE.city} · playing since Mar 2026</p>
            </div>
            <div className="y-me-stats">
              {[
                ["24", "games"],
                ["31h", "on court"],
                ["₹640", "saved"],
              ].map(([v, k]) => (
                <div key={k}>
                  <b className="y-num">{v}</b>
                  <span className="y-muted y-xs">{k}</span>
                </div>
              ))}
            </div>
          </div>
          <nav aria-label="Account" className="y-card y-side-menu">
            {MENU.map(([t, v], i) => (
              <a key={t} href="#" className={i === 0 ? "is-on" : ""}>
                {t}
                <span className="y-muted y-small">{v}</span>
              </a>
            ))}
            <a href="#" className="y-danger">
              Log out
            </a>
          </nav>
        </aside>
        <section className="y-split-wide y-stack-16">
          <h1 className="y-h1 y-h1--sm">Personal details</h1>
          <div className="y-card y-pad y-fields">
            {FIELDS.map((f) => (
              <label key={f.k} className="y-field">
                <span className="y-label">{f.k}</span>
                <span className="y-input">
                  <input defaultValue={f.v} aria-label={f.k} />
                  {f.ok && <span className="y-badge y-badge--ok y-badge--sm">Verified</span>}
                </span>
              </label>
            ))}
          </div>
          <div className="y-card y-pad y-stack-14">
            <div>
              <b className="y-h4">What you play</b>
              <p className="y-muted y-small">We show these first on Home and in search.</p>
            </div>
            <div className="y-chips">
              {SPORTS.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`y-pick${PLAYS.has(s.id) ? " is-on" : ""}`}
                  aria-pressed={PLAYS.has(s.id)}
                >
                  <img src={sportImg(s.id)} alt="" />
                  {s.name}
                  {PLAYS.has(s.id) && <Icon name="check" size={16} stroke={2.6} />}
                </button>
              ))}
            </div>
          </div>
          <div className="y-card y-pad-x-24">
            {TOGGLES.map((g) => (
              <div key={g.t} className="y-toggle-row">
                <span className="y-grow">
                  <b>{g.t}</b>
                  <span className="y-muted y-small">{g.s}</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={g.on}
                  aria-label={g.t}
                  className={`y-switch${g.on ? " is-on" : ""}`}
                />
              </div>
            ))}
          </div>
          <div className="y-row y-justify-end y-gap-10">
            <button type="button" className="y-btn y-btn-text">
              Discard
            </button>
            <button type="button" className="y-btn y-btn-primary">
              Save changes
            </button>
          </div>
        </section>
      </main>
    </Page>
  );
}
