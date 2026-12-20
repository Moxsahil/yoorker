import { ImageResponse } from "next/og";
import { WORDMARK_RATIO, wordmarkImage } from "../../components/brand";
import { getVenuePage } from "../../lib/api";
import { lowestHourly, placeLine, rupees, sportsLine } from "../../lib/format";

export const alt = "Venue on Yoorker";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const WORDMARK = wordmarkImage({ ink: "#ffffff", ball: "#c8f25a", line: "#0a6b45" });
const WORDMARK_WIDTH = 190;

async function googleFont(
  family: string,
  weight: number,
  text: string,
): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&text=${encodeURIComponent(text)}`,
      )
    ).text();
    const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(css)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const venue = await getVenuePage((await params).slug);
  const name = venue?.name ?? "Yoorker";
  const place = venue
    ? `${placeLine(venue)} · ${sportsLine(venue)}`
    : "Book turfs and courts near you";
  const from = venue ? lowestHourly(venue) : null;
  const price = from !== null ? `From ${rupees(from)}/hr` : "Book online";
  const text = `Live slots ${name} ${place} ${price} Book online in a minute`;
  const [bold, medium, rupee] = await Promise.all([
    googleFont("Outfit", 800, text),
    googleFont("Outfit", 500, text),
    googleFont("Noto+Sans", 800, "₹"),
  ]);
  const fonts = [
    ...(bold ? [{ name: "Outfit", data: bold, weight: 800 as const }] : []),
    ...(medium ? [{ name: "Outfit", data: medium, weight: 500 as const }] : []),
    ...(rupee ? [{ name: "Noto Sans", data: rupee, weight: 800 as const }] : []),
  ];
  const safe = (s: string) => (rupee ? s : s.replace(/₹/g, "Rs "));

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: "#0e1537",
        color: "#fff",
        fontFamily: "Outfit",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <img
          src={WORDMARK}
          width={WORDMARK_WIDTH}
          height={Math.round(WORDMARK_WIDTH / WORDMARK_RATIO)}
          alt="Yoorker"
        />
        <span
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontSize: 28,
            fontWeight: 500,
            color: "#4fd49a",
          }}
        >
          <span style={{ width: 14, height: 14, borderRadius: 7, background: "#4fd49a" }} />
          Live slots
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <span
          style={{
            fontSize: name.length > 18 ? 88 : 108,
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: -3,
          }}
        >
          {name}
        </span>
        <span style={{ fontSize: 36, fontWeight: 500, color: "#aeb6e6" }}>{place}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <span
          style={{
            fontSize: 36,
            fontWeight: 800,
            padding: "14px 30px",
            borderRadius: 999,
            background: "#0b8a4c",
          }}
        >
          {safe(price)}
        </span>
        <span style={{ fontSize: 30, fontWeight: 500, color: "#aeb6e6" }}>
          Book online in a minute
        </span>
      </div>
    </div>,
    { ...size, fonts },
  );
}
