import Link from "next/link";

import { Nav } from "../nav";
import { Footer, Icon, Page, type IconName } from "../ui";

const TOPICS: { t: string; d: string; icon: IconName }[] = [
  { t: "Booking a slot", d: "Finding times, pitches and prices", icon: "calendar" },
  { t: "Payments", d: "UPI, cards, failed and pending payments", icon: "card" },
  { t: "Cancelling and refunds", d: "Refund rules and when money comes back", icon: "refund" },
  { t: "Splitting with friends", d: "Payment links, reminders and payback", icon: "users" },
  { t: "At the venue", d: "Gate codes, arriving late, equipment", icon: "qr" },
  { t: "Your account", d: "Sign in, phone number, deleting your account", icon: "user" },
];

const FAQ = [
  "My payment failed but money left my account",
  "Can I change the time after booking?",
  "A friend paid their share. Where is my money?",
  "What if it rains?",
  "How do I delete my account?",
];

export default function HelpPage() {
  return (
    <Page>
      <Nav active="help" />
      <section className="y-help-hero">
        <div className="y-wrap y-wrap--880 y-help-hero-in">
          <h1 className="y-display y-display--sm">How can we help?</h1>
          <label className="y-help-search">
            <Icon name="search" />
            <input placeholder="Search help, e.g. “refund”" aria-label="Search help" />
          </label>
          <p className="y-muted">
            Your next game: <b className="y-ink">Kickback Turf, tonight 6 PM</b> ·{" "}
            <Link href="/v2/booked" className="y-link">
              Get help with this booking
            </Link>
          </p>
        </div>
      </section>
      <main className="y-wrap y-wrap--1120 y-stack-48 y-pad-main y-pad-main--top-48">
        <section className="y-grid y-grid--14 y-grid--320">
          {TOPICS.map((t) => (
            <a key={t.t} href="#faq" className="y-card y-pad-22 y-topic">
              <span className="y-fact-icon y-fact-icon--lg">
                <Icon name={t.icon} size={22} />
              </span>
              <span>
                <b>{t.t}</b>
                <span className="y-muted y-small">{t.d}</span>
              </span>
            </a>
          ))}
        </section>
        <section id="faq" className="y-split y-split--40">
          <div className="y-split-wide">
            <h2 className="y-h2 y-h2--800">Common questions</h2>
            <details className="y-faq" open>
              <summary>When do I get my money back if I cancel?</summary>
              <p className="y-muted">
                It depends on how early you cancel. Each venue shows its rule before you pay. A full
                refund reaches your bank in 3–5 working days. UPI refunds are often faster.
              </p>
              <div className="y-cancel-bar y-cancel-bar--thin" aria-hidden="true">
                <span className="is-full" />
                <span className="is-half" />
                <span className="is-none" />
              </div>
              <div className="y-cancel-labels">
                <span>Full refund</span>
                <span>Half</span>
                <span>None</span>
              </div>
            </details>
            {FAQ.map((q) => (
              <details key={q} className="y-faq">
                <summary>{q}</summary>
                <p className="y-muted">We’ll write this answer before launch.</p>
              </details>
            ))}
          </div>
          <aside className="y-split-side y-card y-card--tint y-pad y-stack-14">
            <b className="y-h3">Still stuck?</b>
            <span className="y-muted">
              We reply on WhatsApp within 15 minutes, 7 AM to midnight.
            </span>
            <a href="#" className="y-btn y-btn-primary y-btn-block">
              Chat on WhatsApp
            </a>
            <a href="mailto:help@yoorker.com" className="y-btn y-btn-outline y-btn-block">
              Email help@yoorker.com
            </a>
            <span className="y-muted y-small">
              At the venue and can’t get in? Call the venue first; the number is on your ticket.
            </span>
          </aside>
        </section>
      </main>
      <Footer />
    </Page>
  );
}
