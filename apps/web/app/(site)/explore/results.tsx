"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";

import { HERE, VENUES, rupees } from "../data";
import { Icon, VenueCard } from "../ui";

const OPEN = VENUES.filter((v) => !v.full).length;

export function Results() {
  const [sel, setSel] = useState("kbt");
  const [map, setMap] = useState(false);
  const picked = VENUES.find((v) => v.id === sel)!;
  return (
    <div className={`y-explore${map ? " is-map" : ""}`}>
      <section className="y-explore-list">
        <div className="y-head">
          <div>
            <h1 className="y-h2 y-h2--800">{OPEN} venues open tonight</h1>
            <p className="y-muted y-sub">All sports · 6–7 PM · within 5 km of {HERE.area}</p>
          </div>
          <button type="button" className="y-chip">
            Sort: Nearest
            <Icon name="down" size={14} stroke={2.2} />
          </button>
        </div>
        <div className="y-grid y-grid--16 y-grid--270">
          {VENUES.map((v) => (
            <div key={v.id} onMouseEnter={() => !v.full && setSel(v.id)}>
              <VenueCard v={v} ring={sel === v.id} />
            </div>
          ))}
        </div>
      </section>
      <aside className="y-explore-map">
        <div className="y-map">
          <img
            src="/images/map-light.webp"
            alt={`Map around ${HERE.area}, ${HERE.city}`}
            className="y-cover"
          />
          <button type="button" className="y-map-area">
            <Icon name="refresh" size={16} stroke={2} />
            Search this area
          </button>
          <div className="y-map-tools">
            <div className="y-zoom">
              <button type="button" aria-label="Zoom in">
                <Icon name="plus" size={18} stroke={2} />
              </button>
              <button type="button" aria-label="Zoom out">
                <Icon name="minus" size={18} stroke={2} />
              </button>
            </div>
            <button type="button" className="y-ibtn y-locate" aria-label="Go to my location">
              <Icon name="locate" stroke={2} />
            </button>
          </div>
          <span className="y-medot" style={{ left: "38%", top: "55%" }} />
          {VENUES.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`y-pin y-pin--tail${sel === v.id ? " is-on" : ""}${v.full ? " is-full" : ""}`}
              style={{ left: v.pin.x, top: v.pin.y }}
              onClick={() => !v.full && setSel(v.id)}
              aria-label={`${v.name}, ${v.full ? "full" : rupees(v.from)}`}
            >
              {v.full ? "Full" : rupees(v.from)}
            </button>
          ))}
          <Link
            href="/venue"
            className={`y-map-pop${parseFloat(picked.pin.y) > 55 ? " is-up" : ""}`}
            style={{ "--x": picked.pin.x, "--y": picked.pin.y } as CSSProperties}
          >
            <img src={picked.photo} alt="" />
            <span>
              <b>{picked.name}</b>
              <span className="y-muted y-small">
                {picked.area} · {picked.km} · from {rupees(picked.from)} /hr
              </span>
              {picked.note && <span className="y-brand y-small y-strong">{picked.note}</span>}
            </span>
          </Link>
        </div>
      </aside>
      <button
        type="button"
        className="y-btn y-btn-ink y-btn-md y-view-toggle"
        onClick={() => setMap((m) => !m)}
      >
        <Icon name={map ? "menu" : "map"} size={18} />
        {map ? "Show list" : "Show map"}
      </button>
    </div>
  );
}
