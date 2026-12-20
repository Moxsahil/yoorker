import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Mark, Wordmark } from "../../components/brand";
import { Icon } from "../../components/icon";
import { ShareButton } from "../../components/share-button";
import { VenueArt } from "../../components/venue-art";
import { getSlots, getVenuePage } from "../../lib/api";
import {
  lowestHourly,
  operatingDate,
  placeLine,
  rupees,
  SPORT_NAMES,
  sportsLine,
  wallTime,
} from "../../lib/format";
import { SlotPicker, type PickerStart } from "./slot-picker";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const venue = await getVenuePage((await params).slug);
  if (!venue) return { title: "Venue not found · Yoorker" };
  const title = `${venue.name}, ${placeLine(venue)}`;
  const from = lowestHourly(venue);
  const courts = `${venue.courts.length} court${venue.courts.length === 1 ? "" : "s"}`;
  const description = `${sportsLine(venue)}. ${courts}${from !== null ? `, from ${rupees(from)} an hour` : ""}. See live slots and book in a minute.`;
  return {
    title: `${title} · Yoorker`,
    description,
    alternates: { canonical: `/${venue.slug}` },
    openGraph: {
      title,
      description,
      url: `/${venue.slug}`,
      siteName: "Yoorker",
      type: "website",
      locale: "en_IN",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function VenueRoute({ params }: Props) {
  const venue = await getVenuePage((await params).slug);
  if (!venue) notFound();

  const now = wallTime(venue.timezone);
  const first = venue.courts.find((c) => c.durations.length > 0);
  let start: PickerStart | null = null;
  if (first) {
    const duration = first.durations[0]!;
    const date = operatingDate(first, now);
    const slots = await getSlots({
      courtId: first.id,
      date,
      minutes: duration.minutes,
      sport: duration.sport,
    }).catch(() => null);
    start = { courtId: first.id, date, durationIndex: 0, slots };
  }

  const sports = [...new Set(venue.courts.flatMap((c) => c.sports))];
  const from = lowestHourly(venue);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${venue.location.lat},${venue.location.lng}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsActivityLocation",
    name: venue.name,
    address: {
      "@type": "PostalAddress",
      streetAddress: venue.address,
      addressLocality: venue.city.name,
      addressRegion: venue.city.state,
      addressCountry: "IN",
    },
    geo: { "@type": "GeoCoordinates", latitude: venue.location.lat, longitude: venue.location.lng },
    image: venue.photos,
  };

  return (
    <>
      <header className="topbar">
        <a href="/" className="logo" aria-label="Yoorker">
          <Mark className="logo-mark" />
          <Wordmark className="logo-word" />
        </a>
        <ShareButton title={venue.name} />
      </header>
      <main className="venue">
        <div className="media">
          {venue.photos[0] ? (
            <img src={venue.photos[0]} alt={`${venue.name}`} />
          ) : (
            <VenueArt id="hero" sport={sports[0] ?? "FOOTBALL"} />
          )}
          {venue.photos.length > 1 && <span className="count">{venue.photos.length} photos</span>}
        </div>

        <div className="vlayout">
          <div className="vhead">
            <h1 className="vt">{venue.name}</h1>
            <p className="where">
              <Icon name="pin" size={16} />
              {placeLine(venue)}
              <a href="#where">Directions</a>
            </p>
            <div className="chips">
              {sports.map((s) => (
                <span key={s} className="tag">
                  {SPORT_NAMES[s]}
                </span>
              ))}
              <span className="tag">
                {venue.courts.length} court{venue.courts.length === 1 ? "" : "s"}
              </span>
              {from !== null && <span className="tag brand">From {rupees(from)}/hr</span>}
            </div>
          </div>

          <div className="side">
            {start ? (
              <SlotPicker venue={venue} now={now} start={start} />
            ) : (
              <section className="card book">
                <div className="book-body">
                  <h2 className="h2">Not taking bookings yet</h2>
                  <p className="muted">
                    {venue.name} hasn’t opened its slots on Yoorker. Check back soon.
                  </p>
                </div>
              </section>
            )}
          </div>

          <div className="about">
            {venue.amenities.length > 0 && (
              <section>
                <h2 className="h2">At the venue</h2>
                <ul className="amg">
                  {venue.amenities.map((a) => (
                    <li key={a}>
                      <Icon name="check" size={16} />
                      {a}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {venue.rules.length > 0 && (
              <section>
                <h2 className="h2">Good to know</h2>
                <ul className="rules card">
                  {venue.rules.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </section>
            )}
            <section id="where">
              <h2 className="h2">Where it is</h2>
              <p className="addr">{venue.address}</p>
              <a className="btn" href={mapsUrl} target="_blank" rel="noopener noreferrer">
                <Icon name="nav" size={16} />
                Open in Google Maps
              </a>
            </section>
          </div>
        </div>
        <footer className="foot">
          <Wordmark className="wm" />
          <p>Book the exact slot you want.</p>
        </footer>
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
