"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { AREAS, HINTS, POPULAR, SPORTS, VENUES, rupees, sportImg } from "./data";
import { Icon, Logo } from "./ui";

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(mq.matches);
    const on = () => setReduce(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduce;
}

function RollingHint() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => setI((n) => (n + 1) % HINTS.length), 2600);
    return () => clearInterval(id);
  }, [reduce]);
  return (
    <span className="y-hint" aria-hidden="true">
      Search for{" "}
      <b key={i} className="y-hint-word">
        “{HINTS[i]}”
      </b>
    </span>
  );
}

function Marked({ text, q }: { text: string; q: string }) {
  const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="y-mark">{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  );
}

const RECENT = [
  {
    title: "Kickback Turf",
    sub: "Football · Sector 52",
    href: "/v2/venue",
    photo: VENUES[0]!.photo,
  },
  {
    title: "Padel near Golf Course Road",
    sub: "Search",
    href: "/v2/explore",
    icon: "recent" as const,
  },
  { title: "Sector 29", sub: "Area · 6 venues", href: "/v2/explore", icon: "pin" as const },
];

function SearchPanel({ q, close }: { q: string; close: () => void }) {
  const low = q.trim().toLowerCase();
  if (!low) {
    return (
      <div className="y-drop-body">
        <div className="y-drop-main">
          <div className="y-drop-head">
            <span>Recent</span>
            <button type="button" className="y-link y-plain">
              Clear
            </button>
          </div>
          {RECENT.map((r) => (
            <Link key={r.title} href={r.href} className="y-hit" onClick={close}>
              <span className="y-hit-tile">
                {r.photo ? <img src={r.photo} alt="" /> : <Icon name={r.icon!} />}
              </span>
              <span className="y-grow">
                <b>{r.title}</b>
                <span className="y-muted y-small">{r.sub}</span>
              </span>
            </Link>
          ))}
          <div className="y-drop-head">
            <span>Popular near Sector 29</span>
          </div>
          <div className="y-chips y-drop-chips">
            {POPULAR.map((p) => (
              <Link key={p} href="/v2/explore" className="y-chip" onClick={close}>
                {p}
              </Link>
            ))}
          </div>
        </div>
        <div className="y-drop-side">
          <p className="y-drop-label">Browse by sport</p>
          <div className="y-drop-sports">
            {SPORTS.map((s) => (
              <Link key={s.id} href="/v2/football" className="y-drop-sport" onClick={close}>
                <img src={sportImg(s.id)} alt="" />
                <span>
                  <b>{s.name}</b>
                  <span className="y-muted">{s.venues} venues</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }
  const sports = SPORTS.filter((s) => s.name.toLowerCase().includes(low));
  const areas = AREAS.filter(([a]) => a.toLowerCase().includes(low));
  const venues = VENUES.filter((v) =>
    [v.name, v.area, v.sports].some((t) => t.toLowerCase().includes(low)),
  );
  if (!sports.length && !areas.length && !venues.length) {
    return (
      <div className="y-drop-empty">
        <span className="y-empty-icon">
          <Icon name="search" size={26} />
        </span>
        <b>No turfs match “{q.trim()}”</b>
        <span className="y-muted">Check the spelling, or try a sport or an area.</span>
      </div>
    );
  }
  return (
    <div className="y-drop-results">
      {sports.length > 0 && <p className="y-drop-label">Sports</p>}
      {sports.map((s) => (
        <Link key={s.id} href="/v2/football" className="y-hit" onClick={close}>
          <span className="y-hit-tile">
            <img src={sportImg(s.id)} alt="" className="y-hit-sport" />
          </span>
          <span className="y-grow">
            <b>
              <Marked text={s.name} q={q.trim()} />
            </b>
            <span className="y-muted y-small">{s.venues} venues near you</span>
          </span>
        </Link>
      ))}
      {areas.length > 0 && <p className="y-drop-label">Areas</p>}
      {areas.map(([a, n]) => (
        <Link key={a} href="/v2/explore" className="y-hit" onClick={close}>
          <span className="y-hit-tile">
            <Icon name="pin" />
          </span>
          <span className="y-grow">
            <b>
              <Marked text={a} q={q.trim()} />
            </b>
            <span className="y-muted y-small">{n} venues · Gurugram</span>
          </span>
        </Link>
      ))}
      {venues.length > 0 && <p className="y-drop-label">Venues</p>}
      {venues.map((v) => (
        <Link key={v.id} href="/v2/venue" className="y-hit" onClick={close}>
          <span className="y-hit-tile">
            <img src={v.photo} alt="" />
          </span>
          <span className="y-grow">
            <b>
              <Marked text={v.name} q={q.trim()} />
            </b>
            <span className="y-muted y-small">
              <Marked text={`${v.sports} · ${v.area} · ${rupees(v.from)}/hr`} q={q.trim()} />
            </span>
          </span>
        </Link>
      ))}
      <Link href="/v2/explore" className="y-hit y-hit-all" onClick={close}>
        <span className="y-hit-tile">
          <Icon name="search" />
        </span>
        <b className="y-grow">See all results for “{q.trim()}”</b>
        <Icon name="arrow" size={18} />
      </Link>
    </div>
  );
}

type Active = "explore" | "sports" | "venues" | "bookings" | "help" | "";

export function Nav({
  guest,
  hero,
  active = "",
  query,
  meta,
}: {
  guest?: boolean;
  hero?: boolean;
  active?: Active;
  query?: string;
  meta?: string;
}) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [past, setPast] = useState(!hero);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const close = () => {
    setOpen(false);
    setQ("");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(e.target.tagName);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === "Escape") {
        setOpen(false);
        setMenu(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  useEffect(() => {
    const finder = hero ? document.getElementById("finder") : null;
    if (!finder) return;
    const io = new IntersectionObserver(
      ([e]) => setPast(!e!.isIntersecting && e!.boundingClientRect.top < 80),
      { rootMargin: "-80px 0px 0px 0px" },
    );
    io.observe(finder);
    return () => io.disconnect();
  }, [hero]);

  const links: [Active, string, string][] = guest
    ? [
        ["explore", "Explore", "/v2/explore"],
        ["sports", "Sports", "/v2/football"],
        ["venues", "For venues", "/v2/for-venues"],
      ]
    : [
        ["explore", "Explore", "/v2/explore"],
        ["bookings", "Bookings", "/v2/bookings"],
        ["help", "Help", "/v2/help"],
      ];

  return (
    <>
      {open && <div className="y-scrim" onClick={close} aria-hidden="true" />}
      {menu && (
        <div className="y-scrim y-scrim--clear" onClick={() => setMenu(false)} aria-hidden="true" />
      )}
      <header className={`y-nav${hero ? " y-nav--hero" : ""}${past || open ? "" : " is-top"}`}>
        <div className="y-nav-in">
          <Logo href={guest ? "/v2" : "/v2/home"} />
          <button type="button" className="y-loc">
            <Icon name="pin" size={18} />
            Sector 29, Gurugram
            <Icon name="down" size={16} stroke={2} />
          </button>
          <div className={`y-search${open ? " is-open" : ""}`}>
            <Icon name="search" />
            {open ? (
              <input
                ref={input}
                className="y-search-input"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Venue, area or sport"
                aria-label="Search venues, sports and areas"
              />
            ) : (
              <button
                type="button"
                className="y-search-open"
                onClick={() => setOpen(true)}
                aria-label={query ? `Search, ${query}` : "Search venues, sports and areas"}
              >
                {query ? (
                  <span className="y-query">
                    <b>{query}</b>
                    <span>{meta}</span>
                  </span>
                ) : (
                  <RollingHint />
                )}
              </button>
            )}
            {open && q && (
              <button
                type="button"
                className="y-plain y-clear"
                aria-label="Clear search"
                onClick={() => {
                  setQ("");
                  input.current?.focus();
                }}
              >
                <Icon name="x" size={18} />
              </button>
            )}
            <span className="y-search-div" />
            <Link
              href="/v2/explore"
              className="y-filter"
              aria-label={query ? "Filters, 1 on" : "Filters"}
            >
              <Icon name="sliders" />
              {query && <span className="y-count">1</span>}
            </Link>
            {open && (
              <div className="y-drop" role="dialog" aria-label="Search">
                <SearchPanel q={q} close={close} />
                <div className="y-drop-foot">
                  <span>
                    <Icon name="pin" size={18} />
                    <b>Playing somewhere else?</b>{" "}
                    <span className="y-muted">Change the area you search in</span>
                  </span>
                  <span className="y-muted y-kbd-hint">
                    Press <kbd>/</kbd> anywhere to search
                  </span>
                </div>
              </div>
            )}
          </div>
          <nav aria-label="Main" className="y-links">
            {links.map(([key, label, href]) => (
              <Link key={key} href={href} className={`y-navlink${active === key ? " is-on" : ""}`}>
                {label}
              </Link>
            ))}
            {guest ? (
              <Link href="/v2/sign-in" className="y-btn y-btn-ink y-btn-md">
                Sign in
              </Link>
            ) : (
              <>
                <Link href="/v2/bookings" className="y-ibtn" aria-label="Notifications">
                  <Icon name="bell" />
                  <span className="y-ibtn-dot" />
                </Link>
                <Link
                  href="/v2/profile"
                  className="y-avatar y-tone-0 y-me"
                  aria-label="Your profile"
                >
                  AK
                </Link>
              </>
            )}
            <button
              type="button"
              className="y-ibtn y-menu-btn"
              aria-label="Menu"
              aria-expanded={menu}
              onClick={() => setMenu((m) => !m)}
            >
              <Icon name={menu ? "x" : "menu"} />
            </button>
          </nav>
          {menu && (
            <nav aria-label="Menu" className="y-menu">
              <button type="button" className="y-menu-loc">
                <Icon name="pin" size={18} />
                <span className="y-grow">
                  <b>Sector 29, Gurugram</b>
                  <span className="y-muted y-small">Change the area you search in</span>
                </span>
              </button>
              {links.map(([key, label, href]) => (
                <Link
                  key={key}
                  href={href}
                  className={active === key ? "is-on" : undefined}
                  onClick={() => setMenu(false)}
                >
                  {label}
                </Link>
              ))}
              <Link href="/v2/pages" onClick={() => setMenu(false)}>
                All pages
              </Link>
              <span className="y-menu-sep" />
              {guest ? (
                <Link
                  href="/v2/sign-in"
                  className="y-btn y-btn-ink y-btn-md"
                  onClick={() => setMenu(false)}
                >
                  Sign in
                </Link>
              ) : (
                <>
                  <Link href="/v2/bookings" className="y-menu-row" onClick={() => setMenu(false)}>
                    <Icon name="bell" size={18} />
                    Notifications
                    <span className="y-menu-dot" />
                  </Link>
                  <Link href="/v2/profile" className="y-menu-row" onClick={() => setMenu(false)}>
                    <span className="y-avatar y-tone-0 y-menu-avatar">AK</span>
                    Arjun Kapoor
                  </Link>
                </>
              )}
            </nav>
          )}
        </div>
      </header>
    </>
  );
}
