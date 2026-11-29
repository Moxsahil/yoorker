import {
  courtSlotsSchema,
  venuePageSchema,
  type CourtSlots,
  type VenuePage,
} from "@yoorker/contracts";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export async function getVenuePage(slug: string): Promise<VenuePage | null> {
  const res = await fetch(`${API_URL}/public/venues/${encodeURIComponent(slug)}`, {
    next: { revalidate: 60 },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Venue page failed with ${res.status}`);
  return venuePageSchema.parse(await res.json());
}

export interface SlotsQuery {
  courtId: string;
  date: string;
  minutes: number;
  sport?: string | null;
}

export async function getSlots(query: SlotsQuery, init?: RequestInit): Promise<CourtSlots> {
  const params = new URLSearchParams({ date: query.date, minutes: String(query.minutes) });
  if (query.sport) params.set("sport", query.sport);
  const res = await fetch(`${API_URL}/courts/${query.courtId}/slots?${params}`, {
    cache: "no-store",
    ...init,
  });
  if (!res.ok) throw new Error(`Slots failed with ${res.status}`);
  return courtSlotsSchema.parse(await res.json());
}
