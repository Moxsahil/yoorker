import { useQueries } from "@tanstack/react-query";

import { api } from "@/lib/api";
import type { Court, CourtPrices, CourtSchedule } from "@/lib/yoorker";

export interface CourtIssue {
  label: string;
  text: string;
  hidden: boolean;
}

export function courtIssue(
  court: Court,
  schedule: CourtSchedule | undefined,
  prices: CourtPrices | undefined,
): CourtIssue | null {
  if (!court.isActive)
    return { label: "Off", text: "Turned off, so players don't see it.", hidden: true };
  if (!schedule) return null;
  if (!schedule.alwaysOpen && schedule.days.every((day) => day.windows.length === 0))
    return {
      label: "No opening hours",
      text: "Not visible to players until you set opening hours.",
      hidden: true,
    };
  if (schedule.durations.length === 0)
    return {
      label: "No booking lengths",
      text: "Players can't book it until you add booking lengths.",
      hidden: false,
    };
  if (
    prices &&
    prices.basePricePerHourPaise === null &&
    prices.rules.length === 0 &&
    schedule.durations.every((d) => d.pricePaise === null)
  )
    return {
      label: "No price",
      text: "Players can't book it until you set a price.",
      hidden: false,
    };
  return null;
}

export function useCourtSetup(courts: Court[], manager: boolean) {
  const schedules = useQueries({
    queries: courts.map((court) => ({
      queryKey: ["schedule", court.id],
      queryFn: () => api<CourtSchedule>(`/courts/${court.id}/schedule`),
    })),
  });
  const prices = useQueries({
    queries: courts.map((court) => ({
      queryKey: ["prices", court.id],
      queryFn: () => api<CourtPrices>(`/courts/${court.id}/prices`),
      enabled: manager,
    })),
  });
  const issues = new Map<string, CourtIssue | null>();
  courts.forEach((court, i) => {
    issues.set(court.id, courtIssue(court, schedules[i]?.data, prices[i]?.data));
  });
  const known = schedules.every((query) => query.data !== undefined);
  const visible = (venueId: string) =>
    courts.some(
      (court, i) =>
        court.venueId === venueId &&
        schedules[i]?.data !== undefined &&
        !issues.get(court.id)?.hidden,
    );
  return { issues, known, visible };
}
