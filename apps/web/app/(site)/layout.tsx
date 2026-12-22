import type { Metadata } from "next";
import localFont from "next/font/local";
import type { CSSProperties, ReactNode } from "react";

import "./site.css";

// Same split as the root layout: the latin-ext face (with ₹) first, limited to Google's range.
const figtreeLatin = localFont({ src: "../fonts/figtree-latin.woff2", weight: "400 800" });
const figtreeLatinExt = localFont({
  src: "../fonts/figtree-latin-ext.woff2",
  weight: "400 800",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

const fontVariables = {
  "--font-figtree": `${figtreeLatinExt.style.fontFamily}, ${figtreeLatin.style.fontFamily}`,
} as CSSProperties;

export const metadata: Metadata = {
  title: "Yoorker · Book turfs and courts near you",
  description:
    "Football, box cricket, badminton and padel near you, in any city. Pick a slot, pay or split it, and show your ticket at the gate.",
  robots: { index: false },
};

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="yk" style={fontVariables}>
      {children}
    </div>
  );
}
