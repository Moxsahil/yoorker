import Link from "next/link";

import { sportPage } from "../data";
import { Nav } from "../nav";
import { Icon, Page } from "../ui";

const GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: "Discover",
    items: [
      ["Home, signed out", "/"],
      ["Home, signed in", "/home"],
      ["Explore, list and map", "/explore"],
      ["Sport page in your city", sportPage("football")],
      ["Sport page, city not open yet", sportPage("football", "pune")],
    ],
  },
  {
    title: "Venue and booking",
    items: [
      ["Venue", "/venue"],
      ["Review and pay", "/checkout"],
      ["You’re booked", "/booked"],
    ],
  },
  {
    title: "Your account",
    items: [
      ["Bookings", "/bookings"],
      ["Profile and settings", "/profile"],
      ["Sign in", "/sign-in"],
    ],
  },
  {
    title: "Venues and help",
    items: [
      ["For venues", "/for-venues"],
      ["Help", "/help"],
    ],
  },
];

export default function PagesIndex() {
  return (
    <Page tint>
      <Nav />
      <main className="y-wrap y-wrap--880 y-stack-24 y-pad-main">
        <div>
          <p className="y-brand y-strong">Website preview</p>
          <h1 className="y-h1">All pages</h1>
          <p className="y-muted y-lead">
            Sample data only. The search bar opens the search panel; press / anywhere to open it.
          </p>
        </div>
        {GROUPS.map((g) => (
          <section key={g.title} className="y-stack-8">
            <p className="y-label">{g.title}</p>
            <div className="y-card y-index">
              {g.items.map(([label, href]) => (
                <Link key={href} href={href}>
                  <span>{label}</span>
                  <span className="y-muted y-small">{href}</span>
                  <Icon name="right" size={18} />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </main>
    </Page>
  );
}
