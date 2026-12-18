import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { MINE, type Booking, type SportId, type VenueId } from "@/data";
import type { ThemePref } from "@/theme";

export type PayKey = "upi" | "gpay" | "phonepe" | "paytm" | "cred" | "card" | "apple" | "bank";

export const PAY_LABEL: Record<PayKey, string> = {
  upi: "UPI",
  gpay: "Google Pay",
  phonepe: "PhonePe",
  paytm: "Paytm",
  cred: "CRED",
  card: "Card",
  apple: "Apple Pay",
  bank: "Net banking",
};

export type State = {
  themePref: ThemePref;
  name: string;
  email: string;
  phone: string;
  sports: SportId[];
  levels: Partial<Record<SportId, number>>;
  times: number[];
  area: string;
  saved: VenueId[];
  pay: PayKey;
  draft: Booking;
  booking: Booking;
  cut: number;
  unread: string[];
  notify: { updates: boolean; reminders: boolean; players: boolean; offers: boolean };
  language: string;
  cancelled: boolean;
  profileDesign: "a" | "b";
};

const initial: State = {
  themePref: "light",
  name: "Kabir Malhotra",
  email: "",
  phone: "9876543210",
  sports: ["cricket", "football"],
  levels: { cricket: 2, football: 1 },
  times: [1, 3],
  area: "Sector 43",
  saved: ["smh", "glp"],
  pay: "upi",
  draft: MINE,
  booking: MINE,
  cut: 0,
  unread: ["a", "b"],
  notify: { updates: true, reminders: true, players: true, offers: false },
  language: "English",
  cancelled: false,
  profileDesign: "a",
};

type Store = State & { set: (patch: Partial<State> | ((s: State) => Partial<State>)) => void };

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const set = useCallback((patch: Partial<State> | ((s: State) => Partial<State>)) => {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);
  const value = useMemo(() => ({ ...state, set }), [state, set]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider missing");
  return s;
}

export const maskPhone = (p: string) =>
  p.length === 10 ? `+91 ${p.slice(0, 2)}••• ••${p.slice(7)}` : "+91 98••• ••210";
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => (w[0] ?? "").toUpperCase())
    .join("") || "KM";
