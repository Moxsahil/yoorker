import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { CSSProperties, ReactNode } from "react";
import "./globals.css";

// Each font is Google's latin file plus its latin-ext file, which has ₹. The latin-ext face goes
// first in the stack and keeps Google's unicode-range, so it only downloads for those characters.
const interLatin = localFont({ src: "./fonts/inter-latin.woff2", weight: "100 900" });
const interLatinExt = localFont({
  src: "./fonts/inter-latin-ext.woff2",
  weight: "100 900",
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
const outfitLatin = localFont({ src: "./fonts/outfit-latin.woff2", weight: "500 900" });
const outfitLatinExt = localFont({
  src: "./fonts/outfit-latin-ext.woff2",
  weight: "500 900",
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
  "--font-ui": `${interLatinExt.style.fontFamily}, ${interLatin.style.fontFamily}`,
  "--font-display": `${outfitLatinExt.style.fontFamily}, ${outfitLatin.style.fontFamily}`,
} as CSSProperties;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "Yoorker",
  description: "Book the exact slot you want.",
};

export const viewport: Viewport = {
  themeColor: "#0e1537",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" style={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
