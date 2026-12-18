import Link from "next/link";

import { PLAYERS } from "../data";
import { Nav } from "../nav";
import { Avatar, Icon, Page } from "../ui";

const METHODS = [
  { mark: "UPI", t: "Google Pay", s: "arjun@okaxis", on: true },
  { mark: "UPI", t: "PhonePe", s: "Opens the app to approve" },
  { mark: "UPI", t: "Any UPI app or ID", s: "Type your UPI ID" },
  { mark: "CARD", t: "Credit or debit card", s: "Visa, Mastercard, RuPay" },
  { mark: "BANK", t: "Netbanking", s: "All major banks" },
];

const BILL = [
  { k: "Pitch A, 60 min", s: "6:00 – 7:00 PM", v: "₹1,400" },
  { k: "Booking fee", s: "Keeps the slot held while you pay", v: "₹20" },
  { k: "PLAY100", s: "Coupon", v: "−₹100", save: true },
];

export default function CheckoutPage() {
  return (
    <Page tint>
      <Nav />
      <main className="y-wrap y-wrap--1120 y-stack-20 y-pad-main y-pad-main--top-24">
        <Link href="/v2/venue" className="y-back">
          <Icon name="left" size={18} stroke={2} />
          Kickback Turf
        </Link>
        <h1 className="y-h1">Review and pay</h1>
        <div className="y-split y-split--24">
          <div className="y-split-wide y-stack-16">
            <section className="y-card y-pad-20 y-summary">
              <img src="/v2/venues/kbt-1.webp" alt="" />
              <div className="y-grow">
                <b className="y-h3">Kickback Turf</b>
                <p className="y-muted">Pitch A · Thu 18 Dec · 6:00 – 7:00 PM</p>
                <p className="y-muted y-small">Football · 5-a-side · Astro · Floodlit</p>
              </div>
              <Link href="/v2/venue" className="y-link">
                Change
              </Link>
            </section>
            <section className="y-card y-pad-20 y-stack-14">
              <div className="y-row-between">
                <div>
                  <b className="y-h3">Split with players</b>
                  <p className="y-muted y-small">
                    You pay now. Friends get a link for ₹264 each, and their shares come back to
                    you.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked="true"
                  aria-label="Split with players"
                  className="y-switch is-on"
                />
              </div>
              <div className="y-row-wrap y-gap-8">
                {PLAYERS.map((p) => (
                  <span key={p.initials} className="y-person-chip">
                    <Avatar p={p} size={30} />
                    {p.name}
                  </span>
                ))}
                <button type="button" className="y-person-add">
                  + Add player
                </button>
              </div>
            </section>
            <section className="y-card y-pad-20 y-coupon">
              <span className="y-coupon-icon">
                <Icon name="tag" />
              </span>
              <div className="y-grow">
                <b>PLAY100 applied</b>
                <p className="y-brand y-small y-strong">You save ₹100 on this game</p>
              </div>
              <button type="button" className="y-btn y-btn-tonal y-btn-xs">
                Remove
              </button>
            </section>
            <section className="y-card y-pad-x-20">
              <h2 className="y-h4 y-methods-title">Pay with</h2>
              {METHODS.map((m) => (
                <label key={m.t} className="y-method">
                  <span className="y-method-mark">{m.mark}</span>
                  <span className="y-grow">
                    <b>{m.t}</b>
                    <span className="y-muted y-small">{m.s}</span>
                  </span>
                  <input type="radio" name="pay" defaultChecked={m.on} />
                </label>
              ))}
            </section>
          </div>
          <aside className="y-card y-pad y-bill y-split-side">
            <h2 className="y-h4">Bill</h2>
            {BILL.map((b) => (
              <div key={b.k} className="y-row-between">
                <span>
                  {b.k}
                  <span className="y-muted y-small">{b.s}</span>
                </span>
                <b className={b.save ? "y-num y-brand" : "y-num"}>{b.v}</b>
              </div>
            ))}
            <div className="y-row-between y-bill-total">
              <b>To pay now</b>
              <b className="y-num">₹1,320</b>
            </div>
            <p className="y-muted y-small">
              Your 4 players pay you back ₹1,056 through their links.
            </p>
            <Link href="/v2/booked" className="y-btn y-btn-primary y-btn-block">
              <Icon name="lock" size={18} stroke={2} />
              Pay ₹1,320
            </Link>
            <p className="y-safe y-safe--left">
              <Icon name="shield" size={16} stroke={2} />
              If the slot is taken while you pay, you aren’t charged. Free cancellation until 12:00
              PM today.
            </p>
          </aside>
        </div>
        <div className="y-paybar">
          <span>
            <b className="y-num">₹1,320</b>
            <span className="y-muted y-small">To pay now</span>
          </span>
          <Link href="/v2/booked" className="y-btn y-btn-primary y-btn-md">
            <Icon name="lock" size={18} stroke={2} />
            Pay
          </Link>
        </div>
      </main>
    </Page>
  );
}
