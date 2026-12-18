import Link from "next/link";
import type { ReactNode } from "react";

import { rupees, type Player, type Slot, type Venue } from "./data";

const PATHS = {
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  sliders: "M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4",
  down: "M6 9l6 6 6-6",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  bell: "M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0",
  heart: "M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z",
  arrow: "M5 12h14M13 6l6 6-6 6",
  ball: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8l3 2.2-1.2 3.6h-3.6L9 10.2z",
  clock: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  locate: "M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 2v4M12 18v4M2 12h4M18 12h4",
  refresh: "M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5",
  check: "M5 12l5 5L20 7",
  x: "M6 6l12 12M18 6L6 18",
  menu: "M4 7h16M4 12h16M4 17h16",
  share: "M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5",
  shield: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5",
  lock: "M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3",
  tag: "M3 12V4h8l10 10-8 8zM7.5 8.5h.01",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  download: "M12 4v11M7 10l5 5 5-5M5 20h14",
  car: "M5 17h14M6 17l1.5-6h9L18 17M7 17v2M17 17v2M8.5 14h.01M15.5 14h.01",
  shower: "M7 4h10v7a5 5 0 0 1-10 0zM5 21h14M12 16v5",
  alert: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v6M12 16.5v.5",
  recent: "M3 12a9 9 0 1 0 3-6.7M3 4v4h4M12 8v4l3 2",
  map: "M9 4l6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14",
  phone: "M6 3h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2z",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z",
  board: "M4 5h7v6H4zM13 5h7v14h-7zM4 13h7v6H4z",
  chart: "M4 19V5M4 19h16M8 15l4-4 3 3 5-6",
  users:
    "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6M3 20c0-3 2.5-5 5-5s5 2 5 5M15 15c2.5 0 5 2 5 5",
  card: "M3 6h18v12H3zM3 10h18M7 15h4",
  refund: "M9 14l-5-5 5-5M4 9h11a5 5 0 0 1 0 10h-3",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  size = 20,
  stroke = 1.8,
}: {
  name: IconName;
  size?: number;
  stroke?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Star() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="var(--star)"
        d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"
      />
    </svg>
  );
}

export function Logo({ href }: { href: string }) {
  return (
    <Link href={href} className="y-logo">
      <span className="y-logo-mark">
        <Icon name="ball" size={20} />
      </span>
      <span className="y-logo-word">Yoorker</span>
    </Link>
  );
}

export function PitchLines() {
  return (
    <svg
      className="y-pitchlines"
      viewBox="0 0 1200 520"
      preserveAspectRatio="none"
      fill="none"
      stroke="#ffffff"
      strokeWidth={2}
      aria-hidden="true"
    >
      <rect x="24" y="24" width="1152" height="472" vectorEffect="non-scaling-stroke" />
      <path d="M600 24v472" vectorEffect="non-scaling-stroke" />
      <circle cx="600" cy="260" r="70" vectorEffect="non-scaling-stroke" />
      <rect x="24" y="150" width="150" height="220" vectorEffect="non-scaling-stroke" />
      <rect x="1026" y="150" width="150" height="220" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function qrPath(seed: number) {
  let s = seed;
  let d = "";
  const on = (x: number, y: number) => {
    d += `M${x} ${y}h1v1h-1z`;
  };
  const finder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 7; x++) {
        const edge = x === 0 || y === 0 || x === 6 || y === 6;
        const core = x > 1 && x < 5 && y > 1 && y < 5;
        if (edge || core) on(ox + x, oy + y);
      }
  };
  finder(0, 0);
  finder(14, 0);
  finder(0, 14);
  for (let y = 0; y < 21; y++)
    for (let x = 0; x < 21; x++) {
      if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue;
      s = (s * 16807) % 2147483647;
      if (s % 100 < 46) on(x, y);
    }
  return d;
}

export function Qr({ size, seed = 7, label }: { size: number; seed?: number; label: string }) {
  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox="0 0 21 21"
      shapeRendering="crispEdges"
    >
      <path d={qrPath(seed)} fill="#121412" />
    </svg>
  );
}

const TONES = ["y-tone-0", "y-tone-1", "y-tone-2", "y-tone-3"];

export function Avatar({ p, size = 32 }: { p: Pick<Player, "initials" | "tone">; size?: number }) {
  return (
    <span className={`y-avatar ${TONES[p.tone]}`} style={{ width: size, height: size }}>
      {p.initials}
    </span>
  );
}

export function SectionHead({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className={action ? "y-head y-head--link" : "y-head"}>
      <div>
        <h2 className="y-h2">{title}</h2>
        {sub && <p className="y-muted y-sub">{sub}</p>}
      </div>
      {action && (
        <Link href={action.href} className="y-link">
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function TimePills({ times, href = "/v2/checkout" }: { times: string[]; href?: string }) {
  return (
    <div className="y-pills">
      {times.map((t) => (
        <Link key={t} href={href} className="y-pill">
          {t}
        </Link>
      ))}
    </div>
  );
}

export function PhotoTop({ v, dots }: { v: Venue; dots?: boolean }) {
  return (
    <>
      <img src={v.photo} alt={v.name} className="y-cover" />
      <span className="y-photo-badge">{v.badge}</span>
      <span className="y-photo-save" aria-hidden="true">
        <Icon name="heart" size={18} />
      </span>
      {dots && (
        <span className="y-dots" aria-hidden="true">
          <span className="is-on" />
          <span />
          <span />
        </span>
      )}
    </>
  );
}

export function VenueCard({ v, ring }: { v: Venue; ring?: boolean }) {
  return (
    <div className={`y-vcard${ring ? " is-on" : ""}${v.full ? " is-full" : ""}`}>
      <Link href="/v2/venue" className="y-vcard-photo">
        <PhotoTop v={v} dots />
      </Link>
      <div className="y-vcard-text">
        <div className="y-row-between">
          <Link href="/v2/venue" className="y-vcard-name">
            {v.name}
          </Link>
          <span className="y-price">
            <b className="y-num">{rupees(v.from)}</b> /hr
          </span>
        </div>
        <span className="y-muted y-small y-vcard-meta">
          {v.area} · {v.km} · {v.sports}
        </span>
      </div>
      {v.full ? (
        <p className="y-muted y-small y-vcard-full">Full tonight · next free tomorrow 6 PM</p>
      ) : (
        <TimePills times={v.tonight} />
      )}
    </div>
  );
}

export function SlotTile({ s, on, href }: { s: Slot; on?: boolean; href?: string }) {
  const sub =
    s.kind === "booked"
      ? "Booked"
      : s.kind === "few"
        ? "1 left"
        : s.kind === "peak"
          ? `${rupees(s.price)} · Peak`
          : rupees(s.price);
  const cls = `y-slot is-${s.kind}${on ? " is-on" : ""}`;
  const body = (
    <>
      <b className="y-num">{s.at}</b>
      <span>{sub}</span>
    </>
  );
  if (href && s.kind !== "booked")
    return (
      <Link href={href} className={cls}>
        {body}
      </Link>
    );
  return <span className={cls}>{body}</span>;
}

export function Facts({ items }: { items: { t: string; s: string; icon: IconName }[] }) {
  return (
    <div className="y-facts">
      {items.map((f) => (
        <div key={f.t} className="y-fact">
          <span className="y-fact-icon">
            <Icon name={f.icon} />
          </span>
          <span>
            <b>{f.t}</b>
            <span className="y-muted y-small">{f.s}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function StoreBadges() {
  return (
    <div className="y-stores">
      <a href="#" className="y-store">
        <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.9-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.5-1-2.5-3.8zM14.1 5.8c.6-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.4-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.3z" />
        </svg>
        <span>
          <small>Download on the</small>App Store
        </span>
      </a>
      <a href="#" className="y-store">
        <svg width={18} height={18} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M4 3.5v17a1 1 0 0 0 1.5.9l14.3-8.5a1 1 0 0 0 0-1.8L5.5 2.6A1 1 0 0 0 4 3.5z" />
        </svg>
        <span>
          <small>Get it on</small>Google Play
        </span>
      </a>
    </div>
  );
}

const FOOT: { title: string; items: [string, string][] }[] = [
  {
    title: "Play",
    items: [
      ["Football", "/v2/football"],
      ["Box cricket", "/v2/explore"],
      ["Badminton", "/v2/explore"],
      ["Padel", "/v2/explore"],
      ["Pickleball", "/v2/explore"],
    ],
  },
  {
    title: "Areas",
    items: [
      ["Sector 29", "/v2/explore"],
      ["Golf Course Road", "/v2/explore"],
      ["Sohna Road", "/v2/explore"],
      ["DLF Phase 4", "/v2/explore"],
      ["Sushant Lok", "/v2/explore"],
    ],
  },
  {
    title: "Yoorker",
    items: [
      ["For venues", "/v2/for-venues"],
      ["Help", "/v2/help"],
      ["Your bookings", "/v2/bookings"],
      ["Sign in", "/v2/sign-in"],
      ["All pages", "/v2/pages"],
    ],
  },
];

export function Footer() {
  return (
    <footer className="y-foot">
      <div className="y-wrap y-foot-in">
        <div className="y-foot-top">
          <div className="y-foot-brand">
            <Logo href="/v2" />
            <p>
              Book turfs and courts in Gurugram. Pick a slot, pay or split it, show your ticket at
              the gate.
            </p>
            <StoreBadges />
          </div>
          {FOOT.map((c) => (
            <nav key={c.title} aria-label={c.title} className="y-foot-col">
              <p>{c.title}</p>
              {c.items.map(([label, href]) => (
                <Link key={label} href={href}>
                  {label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className="y-foot-end">
          <span>© 2026 Yoorker</span>
          <a href="#">Terms</a>
          <a href="#">Privacy</a>
          <a href="#">Refund policy</a>
          <span className="y-foot-note">Prices in ₹, including taxes</span>
        </div>
      </div>
    </footer>
  );
}

export function Page({ children, tint }: { children: ReactNode; tint?: boolean }) {
  return <div className={tint ? "y-page y-page--tint" : "y-page"}>{children}</div>;
}
