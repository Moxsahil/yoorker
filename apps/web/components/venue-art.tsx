import type { VenuePage } from "@yoorker/contracts";

type Sport = VenuePage["courts"][number]["sports"][number];
type Kind = "turf" | "box" | "indoor" | "court" | "hoop";
type Tone = "night" | "dusk" | "day";

const KIND: Record<Sport, Kind> = {
  FOOTBALL: "turf",
  CRICKET: "box",
  BADMINTON: "indoor",
  PICKLEBALL: "court",
  TENNIS: "court",
  BASKETBALL: "hoop",
};

function scene(id: string, kind: Kind, tone: Tone): string {
  const sky =
    tone === "night"
      ? ["#070b26", "#1b2a74"]
      : tone === "dusk"
        ? ["#2b1d5e", "#f39150"]
        : ["#5fb4ff", "#dff2ff"];
  let s =
    `<svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>` +
    `<linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>` +
    `<radialGradient id="${id}g"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset=".25" stop-color="#ffe58a" stop-opacity=".45"/><stop offset="1" stop-color="#ffe58a" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d79552"/><stop offset="1" stop-color="#9a5b28"/></linearGradient></defs>`;
  if (kind === "indoor") {
    s += `<rect width="400" height="225" fill="#232850"/><rect width="400" height="96" fill="#2f3566"/>`;
    for (let x = 30; x < 400; x += 70) {
      s += `<rect x="${x - 18}" y="14" width="36" height="5" rx="2" fill="#fffbe6"/><ellipse cx="${x}" cy="20" rx="46" ry="26" fill="url(#${id}g)" opacity=".55"/>`;
    }
    s += `<rect x="0" y="80" width="400" height="16" fill="#3a4180"/><path d="M-40 225 70 96h260l110 129z" fill="url(#${id}w)"/>`;
    for (let i = 1; i < 12; i++)
      s += `<path d="M${70 + i * 23.6} 96 ${-40 + i * 43.6} 225" stroke="#7a4518" stroke-opacity=".35"/>`;
    s +=
      `<path d="M110 106h180l52 104H58z" fill="#1f7a55" opacity=".9"/>` +
      `<path d="M110 106h180l52 104H58zM200 106v104M96 134h208M79 170h242" fill="none" stroke="#fff" stroke-width="1.6" opacity=".9"/>` +
      `<path d="M72 150h256" stroke="#e6e6e6" stroke-width="2"/><rect x="72" y="134" width="256" height="16" fill="#fff" opacity=".18"/>` +
      `<path d="M72 134v18M328 134v18" stroke="#ddd" stroke-width="3"/>`;
    return s + "</svg>";
  }
  s += `<rect width="400" height="225" fill="url(#${id}k)"/>`;
  if (tone === "night") {
    for (let i = 0; i < 14; i++)
      s += `<circle cx="${(i * 67) % 400}" cy="${8 + ((i * 29) % 50)}" r="${i % 3 ? 0.8 : 1.3}" fill="#fff" opacity=".7"/>`;
  }
  if (tone === "day")
    s += `<circle cx="330" cy="36" r="16" fill="#fff6c8"/><ellipse cx="90" cy="40" rx="34" ry="9" fill="#fff" opacity=".7"/>`;
  const city = tone === "day" ? "#7aa6c9" : tone === "dusk" ? "#3a2560" : "#0d1440";
  for (let cx = 0, k = 3; cx < 400; k++) {
    const w = 18 + ((k * 7) % 22);
    const h = 14 + ((k * 13) % 34);
    s += `<rect x="${cx}" y="${96 - h}" width="${w}" height="${h}" fill="${city}"/>`;
    if (tone !== "day") {
      for (let wy = 96 - h + 5; wy < 92; wy += 7) {
        for (let wx = cx + 3; wx < cx + w - 3; wx += 6) {
          if ((wx + wy + k) % 3 === 0)
            s += `<rect x="${wx}" y="${wy}" width="2" height="2.5" fill="#ffd77a" opacity=".7"/>`;
        }
      }
    }
    cx += w + 2;
  }
  if (kind === "court") {
    s += `<rect x="0" y="96" width="400" height="129" fill="#2f8f5b"/>`;
    for (let t = 0; t < 400; t += 26)
      s += `<circle cx="${t}" cy="98" r="14" fill="${tone === "day" ? "#2c7a45" : "#1d3d2b"}"/>`;
    s +=
      `<path d="M60 112h280l60 113H0z" fill="#2d63c4"/>` +
      `<path d="M78 118h244l52 100H26zM200 118v100M70 136h260M48 178h304" fill="none" stroke="#fff" stroke-width="1.8"/>` +
      `<path d="M38 156h324" stroke="#fff" stroke-width="2.5"/>`;
  } else if (kind === "hoop") {
    s +=
      `<rect x="0" y="96" width="400" height="129" fill="#45506e"/><path d="M50 104h300l70 121H-20z" fill="#d9783a"/>` +
      `<path d="M70 110h260l56 108H14zM200 110v108M160 110v38h80v-38M160 148a40 12 0 0 0 80 0" fill="none" stroke="#fff" stroke-width="1.8"/>` +
      `<path d="M200 82v28" stroke="#9aa3b8" stroke-width="3"/><rect x="182" y="58" width="36" height="24" fill="#fff" opacity=".92"/>` +
      `<ellipse cx="200" cy="84" rx="8" ry="2.6" fill="none" stroke="#ff6b2c" stroke-width="2.2"/>`;
  } else {
    for (let x = 0; x <= 400; x += 10)
      s += `<path d="M${x} 60v38" stroke="#c9d3ff" stroke-opacity=".18"/>`;
    const ys = [98, 105, 114, 125, 139, 156, 177, 200, 225];
    for (let i = 0; i < ys.length - 1; i++) {
      const a = ys[i]!;
      const b = ys[i + 1]!;
      const xa = 60 - (a - 98) * 0.63;
      const xb = 60 - (b - 98) * 0.63;
      s += `<path d="M${xa} ${a}H${400 - xa}L${400 - xb} ${b}H${xb}z" fill="${i % 2 ? "#1f8a4e" : "#1a7743"}"/>`;
    }
    s +=
      `<path d="M76 104h248l66 114H10zM200 104v114" fill="none" stroke="#fff" stroke-width="1.8" opacity=".9"/>` +
      `<ellipse cx="200" cy="148" rx="46" ry="12" fill="none" stroke="#fff" stroke-width="1.8" opacity=".9"/>` +
      `<rect x="186" y="94" width="28" height="10" fill="none" stroke="#fff" stroke-width="2"/>`;
    if (kind === "box") {
      for (let x = 0; x <= 400; x += 16)
        s += `<path d="M${x} 0V225" stroke="#fff" stroke-opacity=".09"/>`;
      s += `<rect x="186" y="120" width="28" height="56" fill="#d6b48a" opacity=".55"/>`;
    }
  }
  if (tone !== "day") {
    for (const x of [34, 366]) {
      s += `<path d="M${x} 225V38" stroke="#3b4366" stroke-width="3"/><rect x="${x - 13}" y="30" width="26" height="10" rx="2" fill="#e8ecff"/><circle cx="${x}" cy="36" r="70" fill="url(#${id}g)"/>`;
    }
  }
  return s + "</svg>";
}

export function VenueArt({
  id,
  sport,
  tone = "night",
  className,
}: {
  id: string;
  sport: Sport;
  tone?: Tone;
  className?: string;
}) {
  // Our own fixed drawing, never user input, so inserting it as markup is safe.
  return (
    <div className={className} dangerouslySetInnerHTML={{ __html: scene(id, KIND[sport], tone) }} />
  );
}
