import {
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  bookingSchema,
  courtSlotsSchema,
  discoverVenuesSchema,
  myBookingsSchema,
  venuePageSchema,
  type CreateBooking,
  type MyBookings,
  type MyBookingView,
} from "@yoorker/contracts";
import { useCallback } from "react";

import type { Sport } from "@/format";

import { api, query, send } from "./client";

export type Coords = { lat: number; lng: number };

export function useNearby(here: Coords | null, sport?: Sport) {
  return useQuery({
    queryKey: ["nearby", here?.lat, here?.lng, sport],
    enabled: here !== null,
    queryFn: () =>
      api(
        `/discover/venues?${query({ lat: here!.lat, lng: here!.lng, sport, limit: 20 })}`,
        discoverVenuesSchema,
      ),
  });
}

export function useVenuePage(slug: string | undefined) {
  return useQuery({
    queryKey: ["venue", slug],
    enabled: !!slug,
    queryFn: () => api(`/public/venues/${encodeURIComponent(slug!)}`, venuePageSchema),
  });
}

export function useCourtSlots(
  courtIds: string[],
  date: string,
  minutes: number,
  sport: Sport | undefined,
) {
  return useQueries({
    queries: courtIds.map((courtId) => ({
      queryKey: ["slots", courtId, date, minutes, sport],
      refetchInterval: 30_000,
      queryFn: () =>
        api(`/courts/${courtId}/slots?${query({ date, minutes, sport })}`, courtSlotsSchema),
    })),
  });
}

export function useMyBookings(when: MyBookingView, enabled = true) {
  return useInfiniteQuery({
    queryKey: ["my-bookings", when],
    enabled,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last: MyBookings) => last.nextCursor ?? undefined,
    queryFn: ({ pageParam }) =>
      api(`/me/bookings?${query({ when, cursor: pageParam, limit: 20 })}`, myBookingsSchema),
  });
}

export function useBooking(id: string | undefined) {
  return useQuery({
    queryKey: ["booking", id],
    enabled: !!id,
    queryFn: () => api(`/bookings/${id}`, bookingSchema),
  });
}

export function useHold() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ courtId, ...body }: CreateBooking & { courtId: string }) =>
      api(`/courts/${courtId}/bookings`, bookingSchema, { method: "POST", body }),
    onSettled: () => client.invalidateQueries({ queryKey: ["my-bookings"] }),
  });
}

export function useLeaveHold() {
  const client = useQueryClient();
  return useCallback(
    (bookingId: string) =>
      void send(`/bookings/${bookingId}/cancel`, { method: "POST" })
        .catch(() => undefined)
        .then(() => {
          void client.invalidateQueries({ queryKey: ["my-bookings"] });
          void client.invalidateQueries({ queryKey: ["slots"] });
        }),
    [client],
  );
}
