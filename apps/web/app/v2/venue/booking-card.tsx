"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { EVENING, rupees } from "../data";
import { Icon } from "../ui";

const DAYS = [
  { day: "Thu", date: 18, hint: "Today" },
  { day: "Fri", date: 19, hint: "₹1.4k" },
  { day: "Sat", date: 20, hint: "Full", off: true },
  { day: "Sun", date: 21, hint: "₹1.8k" },
  { day: "Mon", date: 22, hint: "₹1.2k" },
];

const PITCHES = [
  { id: "a", name: "Pitch A", size: "5-a-side", extra: 0 },
  { id: "b", name: "Pitch B", size: "7-a-side", extra: 800 },
];

export function BookingCard() {
  const [sport, setSport] = useState("Football");
  const [day, setDay] = useState(18);
  const [at, setAt] = useState("6:00 PM");
  const [pitch, setPitch] = useState("a");
  const chosen = EVENING.find((s) => s.at === at)!;
  const extra = PITCHES.find((p) => p.id === pitch)!.extra;
  const total = chosen.price + extra;
  const end = EVENING[EVENING.findIndex((s) => s.at === at) + 1]?.at ?? "11:00 PM";
  const dayLabel = DAYS.find((d) => d.date === day)!;
  const when = `${dayLabel.day} ${day} · ${at.replace(" PM", "")} – ${end}`;
  const card = useRef<HTMLElement>(null);
  const [away, setAway] = useState(false);

  useEffect(() => {
    const el = card.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setAway(!e!.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <aside ref={card} className="y-book" aria-label="Book a slot">
        <div>
          <p className="y-muted">
            From <b className="y-book-price y-num">₹1,400</b> /hr
          </p>
          <p className="y-warn y-small">Peak 6–10 PM ₹1,800</p>
        </div>
        <div className="y-seg y-seg--block" role="tablist" aria-label="Sport">
          {["Football", "Box cricket"].map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={sport === s}
              className={sport === s ? "is-on" : ""}
              onClick={() => setSport(s)}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="y-days" role="radiogroup" aria-label="Day">
          {DAYS.map((d) => (
            <button
              key={d.date}
              type="button"
              role="radio"
              aria-checked={day === d.date}
              disabled={d.off}
              className={`y-day${day === d.date ? " is-on" : ""}`}
              onClick={() => setDay(d.date)}
            >
              <span>{d.day}</span>
              <b>{d.date}</b>
              <span>{d.hint}</span>
            </button>
          ))}
        </div>
        <div>
          <p className="y-label">Time · 60 min</p>
          <div className="y-slots" role="radiogroup" aria-label="Time">
            {EVENING.map((s) => {
              const sub =
                s.kind === "booked"
                  ? "Booked"
                  : s.kind === "few"
                    ? "1 left"
                    : s.kind === "peak"
                      ? `${rupees(s.price)} · Peak`
                      : rupees(s.price);
              return (
                <button
                  key={s.at}
                  type="button"
                  role="radio"
                  aria-checked={at === s.at}
                  disabled={s.kind === "booked"}
                  className={`y-slot is-${s.kind}${at === s.at ? " is-on" : ""}`}
                  onClick={() => setAt(s.at)}
                >
                  <b className="y-num">{s.at}</b>
                  <span>{sub}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="y-stack-8">
          <p className="y-label">Pitch</p>
          {PITCHES.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`y-pitch-opt${pitch === p.id ? " is-on" : ""}`}
              aria-pressed={pitch === p.id}
              onClick={() => setPitch(p.id)}
            >
              <span>
                <b>{p.name}</b> <span className="y-muted">· {p.size}</span>
              </span>
              {pitch === p.id ? (
                <b className="y-brand">Selected</b>
              ) : (
                <span className="y-muted">+{rupees(p.extra)}</span>
              )}
            </button>
          ))}
        </div>
        <div className="y-book-total">
          <span className="y-muted y-small">{when}</span>
          <b className="y-num">{rupees(total)}</b>
        </div>
        <Link href="/v2/checkout" className="y-btn y-btn-primary y-btn-block">
          Book slot
        </Link>
        <p className="y-safe">
          <Icon name="shield" size={16} stroke={2} />
          Free cancellation until 12:00 PM today
        </p>
      </aside>
      <div className={`y-bookbar${away ? " is-on" : ""}`} inert={!away}>
        <span>
          <b className="y-num">{rupees(total)}</b>
          <span className="y-muted y-small">{when}</span>
        </span>
        <Link href="/v2/checkout" className="y-btn y-btn-primary y-btn-md">
          Book slot
        </Link>
      </div>
    </>
  );
}
