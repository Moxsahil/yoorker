import type { VenuePage, VenuePageCourt } from "@yoorker/contracts";

import { messageOf } from "./api/client";
import { useCourtSlots } from "./api/queries";
import { SPORT_OPTIONS, type Sport } from "./format";

export type CourtPrice = { courtId: string; pricePaise: number };

export type TimeOption = {
  startsAt: string;
  start: string;
  end: string;
  free: CourtPrice[];
  courts: number;
};

export const venueSports = (venue: VenuePage): Sport[] => {
  const all = new Set(venue.courts.flatMap((c) => c.sports));
  return SPORT_OPTIONS.filter((s) => all.has(s));
};

const fits = (court: VenuePageCourt, sport: Sport | undefined) =>
  !sport || court.sports.includes(sport);

export function lengthsFor(venue: VenuePage, sport: Sport | undefined): number[] {
  const minutes = venue.courts
    .filter((c) => fits(c, sport))
    .flatMap((c) => c.durations.filter((d) => !sport || !d.sport || d.sport === sport))
    .map((d) => d.minutes);
  return [...new Set(minutes)].sort((a, b) => a - b);
}

export function courtsFor(venue: VenuePage, sport: Sport | undefined, minutes: number) {
  return venue.courts.filter(
    (c) =>
      fits(c, sport) &&
      c.durations.some((d) => d.minutes === minutes && (!sport || !d.sport || d.sport === sport)),
  );
}

export function useTimes(
  venue: VenuePage | undefined,
  date: string,
  minutes: number,
  sport: Sport | undefined,
) {
  const courts = venue ? courtsFor(venue, sport, minutes) : [];
  const results = useCourtSlots(
    courts.map((c) => c.id),
    date,
    minutes,
    sport,
  );
  const byStart = new Map<string, TimeOption>();
  results.forEach((result, i) => {
    const courtId = courts[i]?.id;
    if (!courtId) return;
    for (const slot of result.data?.slots ?? []) {
      if (slot.status === "PAST") continue;
      const option = byStart.get(slot.startsAt) ?? {
        startsAt: slot.startsAt,
        start: slot.start,
        end: slot.end,
        free: [],
        courts: 0,
      };
      option.courts += 1;
      if (slot.status === "FREE" && slot.pricePaise !== null) {
        option.free.push({ courtId, pricePaise: slot.pricePaise });
      }
      byStart.set(slot.startsAt, option);
    }
  });
  const failed = results.find((r) => r.isError);
  return {
    courts,
    times: [...byStart.values()].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    loading: courts.length > 0 && results.some((r) => r.isPending),
    error: failed ? messageOf(failed.error) : null,
    refetch: () => results.forEach((r) => void r.refetch()),
  };
}

export const cheapest = (option: TimeOption) =>
  option.free.reduce<number | null>(
    (min, c) => (min === null || c.pricePaise < min ? c.pricePaise : min),
    null,
  );
