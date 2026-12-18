import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CITIES, SPORTS, VENUES, rupees, sportImg, sportPage, type Sport } from "../../../data";
import { Nav } from "../../../nav";
import { Footer, Icon, Page, PitchLines, TimePills } from "../../../ui";

type Params = Promise<{ city: string; sport: string }>;

function cityName(slug: string): string {
  return (
    CITIES.find((c) => c.slug === slug)?.name ??
    slug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ")
  );
}

async function resolve(params: Params) {
  const { city, sport: sportId } = await params;
  const sport = SPORTS.find((s) => s.id === sportId);
  if (!sport || !/^[a-z]+(-[a-z]+)*$/.test(city)) notFound();
  const live = CITIES.some((c) => c.slug === city && c.live);
  const venues = live
    ? VENUES.filter((v) => v.sports.toLowerCase().includes(sport.name.toLowerCase()))
    : [];
  return { city, name: cityName(city), sport, live, venues };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { name, sport } = await resolve(params);
  return { title: `${sport.name} in ${name} · Yoorker` };
}

const round100 = (n: number) => Math.round(n / 100) * 100;

export default async function SportPage({ params }: { params: Params }) {
  const { city, name, sport, live, venues } = await resolve(params);

  return (
    <Page>
      <Nav guest active="sports" />
      <section className="y-sport-hero">
        <PitchLines />
        <div className="y-wrap y-sport-hero-in">
          <div className="y-sport-hero-text">
            <nav aria-label="Breadcrumb" className="y-crumbs y-crumbs--light">
              <Link href="/">{name}</Link> › <span>{sport.name}</span>
            </nav>
            <h1 className="y-display y-display--md">
              {sport.name} in {name}
            </h1>
            <p className="y-hero-lead">
              {venues.length > 0
                ? `${venues.length} ${venues.length === 1 ? "venue" : "venues"} you can book now. Pick an hour and split it with your team.`
                : `No ${sport.name.toLowerCase()} venues take bookings in ${name} yet.`}
            </p>
            {venues.length > 0 && <Facts venues={venues} />}
          </div>
          <img src={sportImg(sport.id)} alt="" className="y-sport-hero-ball" />
        </div>
      </section>

      <main className="y-wrap y-stack-28 y-pad-main">
        {venues.length > 0 ? (
          <Listing venues={venues} sport={sport} />
        ) : (
          <NotYet city={city} name={name} sport={sport} live={live} />
        )}
        <section className="y-section y-gap-14">
          <h2 className="y-h2">Other sports in {name}</h2>
          <div className="y-chips">
            {SPORTS.filter((s) => s.id !== sport.id).map((s) => (
              <Link key={s.id} href={sportPage(s.id, city)} className="y-chip y-chip--img">
                <img src={sportImg(s.id)} alt="" />
                {s.name}
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </Page>
  );
}

function Facts({ venues }: { venues: typeof VENUES }) {
  const prices = venues.map((v) => v.from);
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const nearest = venues.map((v) => parseFloat(v.km)).sort((a, b) => a - b)[0]!;
  const facts = [
    { v: low === high ? rupees(low) : `${rupees(low)} – ${rupees(high)}`, k: "per hour" },
    { v: String(venues.length), k: venues.length === 1 ? "venue" : "venues" },
    { v: `${nearest} km`, k: "to the nearest" },
  ];
  return (
    <div className="y-row-wrap">
      {facts.map((f) => (
        <div key={f.k} className="y-fact-glass">
          <b className="y-num">{f.v}</b>
          <span>{f.k}</span>
        </div>
      ))}
    </div>
  );
}

function Listing({ venues, sport }: { venues: typeof VENUES; sport: Sport }) {
  const areas = ["All areas", ...new Set(venues.map((v) => v.area))];
  const low = Math.min(...venues.map((v) => v.from));
  const prices = [
    { k: "Morning", v: low, w: "50%", peak: false },
    { k: "Afternoon", v: round100(low * 1.1), w: "55%", peak: false },
    { k: "Evening", v: round100(low * 1.5), w: "90%", peak: true },
    { k: "Late night", v: round100(low * 1.2), w: "60%", peak: false },
  ];
  const faq = [
    {
      q: "Can I cancel?",
      a: "Free until 6 hours before you play at most venues. Each venue page shows its rule.",
    },
    {
      q: "Do I need my own gear?",
      a: `Most venues lend what you need for ${sport.name.toLowerCase()}. The venue page lists it.`,
    },
    {
      q: "Can friends pay their share?",
      a: "Yes. Pay for the booking, send the split link, and each friend pays their part.",
    },
  ];
  return (
    <>
      <div className="y-chips">
        {areas.map((a, i) => (
          <button key={a} type="button" className={`y-chip${i === 0 ? " is-on" : ""}`}>
            {a}
          </button>
        ))}
      </div>
      <div className="y-split y-split--40">
        <section className="y-split-wide">
          {venues.map((v) => (
            <div key={v.id} className="y-rank">
              <Link href="/venue" className="y-rank-photo">
                <img src={v.photo} alt={v.name} className="y-cover" />
              </Link>
              <div className="y-rank-text">
                <div className="y-row-between">
                  <Link href="/venue" className="y-rank-name">
                    {v.name}
                  </Link>
                  <span className="y-price">
                    From <b className="y-num">{rupees(v.from)}</b> /hr
                  </span>
                </div>
                <span className="y-muted y-small">
                  {v.area} · {v.km} · {v.sports}
                </span>
                <div className="y-dotlist">
                  <span>{v.badge}</span>
                  {v.note && <span>{v.note}</span>}
                </div>
                <div className="y-row-wrap y-gap-6">
                  <span className="y-muted y-small">
                    {v.full ? "Full tonight, next free" : "Tonight"}
                  </span>
                  <TimePills times={v.tonight} />
                </div>
              </div>
            </div>
          ))}
          <Link href="/explore" className="y-btn y-btn-outline y-btn-md y-top-20">
            Show them on the map
          </Link>
        </section>
        <aside className="y-split-side y-stack-20">
          <div className="y-card y-pad y-stack-14">
            <div>
              <h2 className="y-h3">Evenings cost more</h2>
              <p className="y-muted y-small">Typical price for one hour</p>
            </div>
            {prices.map((p) => (
              <div key={p.k} className="y-bar-row">
                <span className="y-muted">{p.k}</span>
                <span className="y-bar">
                  <span className={p.peak ? "is-peak" : ""} style={{ width: p.w }} />
                </span>
                <b className="y-num">{rupees(p.v)}</b>
              </div>
            ))}
            <p className="y-muted y-small">Peak is 6–10 PM on weekdays and all weekend.</p>
          </div>
          <div className="y-card y-card--tint y-pad">
            <h2 className="y-h3">Good to know</h2>
            {faq.map((f) => (
              <div key={f.q} className="y-qa">
                <b>{f.q}</b>
                <span className="y-muted">{f.a}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}

function NotYet({
  city,
  name,
  sport,
  live,
}: {
  city: string;
  name: string;
  sport: Sport;
  live: boolean;
}) {
  const liveCities = CITIES.filter((c) => c.live && c.slug !== city);
  return (
    <div className="y-split y-split--40">
      <section className="y-split-wide y-card y-pad y-stack-14">
        <span className="y-empty-icon">
          <Icon name="pin" size={26} />
        </span>
        <h2 className="y-h2">
          {live ? `No ${sport.name.toLowerCase()} venues in ${name} yet` : `Not in ${name} yet`}
        </h2>
        <p className="y-muted">
          Yoorker works in every city. It opens in a place as soon as a venue there signs up. Leave
          your email and we’ll tell you when you can book {sport.name.toLowerCase()} in {name}.
        </p>
        <label className="y-field">
          <span className="y-label">Email</span>
          <span className="y-input">
            <input type="email" placeholder="you@example.com" />
          </span>
        </label>
        <button type="button" className="y-btn y-btn-primary y-btn-md">
          Tell me when it opens
        </button>
        {liveCities.length > 0 && (
          <div className="y-stack-14 y-top-20">
            <p className="y-muted y-small">Taking bookings now in</p>
            <div className="y-chips">
              {liveCities.map((c) => (
                <Link key={c.slug} href={sportPage(sport.id, c.slug)} className="y-chip">
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
      <aside className="y-split-side y-card y-card--tint y-pad y-stack-14">
        <h2 className="y-h3">Own a venue in {name}?</h2>
        <p className="y-muted">
          List it free. Players near you can find and book it the same day, and you run walk-ins and
          check-ins from one place.
        </p>
        <Link href="/for-venues" className="y-btn y-btn-ink y-btn-md">
          List your venue
        </Link>
      </aside>
    </div>
  );
}
