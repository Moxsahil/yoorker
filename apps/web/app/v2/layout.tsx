import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import type { ReactNode } from "react";

import "./v2.css";

const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-figtree",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Yoorker · Book turfs and courts in Gurugram",
  description:
    "Football, box cricket, badminton and padel across Gurugram. Pick a slot, pay or split it, and show your ticket at the gate.",
  robots: { index: false },
};

export default function V2Layout({ children }: { children: ReactNode }) {
  return <div className={`yk ${figtree.variable}`}>{children}</div>;
}
