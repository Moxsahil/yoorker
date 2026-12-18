import Link from "next/link";

import { Nav } from "../nav";
import { Icon, Page } from "../ui";

const GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: "Discover",
    items: [
      ["Home, signed out", "/v2"],
      ["Home, signed in", "/v2/home"],
      ["Explore, list and map", "/v2/explore"],
      ["Football page", "/v2/football"],
    ],
  },
  {
    title: "Venue and booking",
    items: [
      ["Venue", "/v2/venue"],
      ["Review and pay", "/v2/checkout"],
      ["You’re booked", "/v2/booked"],
    ],
  },
  {
    title: "Your account",
    items: [
      ["Bookings", "/v2/bookings"],
      ["Profile and settings", "/v2/profile"],
      ["Sign in", "/v2/sign-in"],
    ],
  },
  {
    title: "Venues and help",
    items: [
      ["For venues", "/v2/for-venues"],
      ["Help", "/v2/help"],
    ],
  },
];

export default function PagesIndex() {
  return (
    <Page tint>
      <Nav />
      <main className="y-wrap y-wrap--880 y-stack-24 y-pad-main">
        <div>
          <p className="y-brand y-strong">Website preview · v2</p>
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
