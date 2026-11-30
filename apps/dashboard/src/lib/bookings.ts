import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { API_BASE, ApiError, api } from "./api";
import type {
  BookingCalendar,
  BookingList,
  BookingListView,
  BookingStatus,
  PaymentStatus,
} from "./yoorker";

const retryServerErrors = (failures: number, error: Error) =>
  !(error instanceof ApiError && error.status < 500) && failures < 2;

export interface BookingFilters {
  when: BookingListView;
  q: string;
  courtId: string | null;
  status: BookingStatus | null;
  payment: PaymentStatus | null;
}

export function useBookingCalendar(venueId: string | undefined, from: string, days: number) {
  return useQuery({
    queryKey: ["desk", venueId, "calendar", from, days],
    queryFn: () =>
      api<BookingCalendar>(`/venues/${venueId}/bookings/calendar?from=${from}&days=${days}`),
    enabled: Boolean(venueId),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    retry: retryServerErrors,
  });
}

export function useBookingList(venueId: string | undefined, filters: BookingFilters) {
  return useInfiniteQuery({
    queryKey: ["desk", venueId, "list", filters],
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ when: filters.when });
      if (filters.q.trim()) params.set("q", filters.q.trim());
      if (filters.courtId) params.set("courtId", filters.courtId);
      if (filters.status) params.set("status", filters.status);
      if (filters.payment) params.set("payment", filters.payment);
      if (pageParam) params.set("cursor", pageParam);
      return api<BookingList>(`/venues/${venueId}/bookings?${params}`);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    enabled: Boolean(venueId),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    retry: retryServerErrors,
  });
}

/**
 * Keeps the venue's bookings fresh: the API streams slot_changed whenever a booking or block
 * changes (TURF-307), and every bookings query for the venue is fetched again.
 */
export function useLiveBookings(venueId: string | undefined): boolean {
  const client = useQueryClient();
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    if (!venueId) return;
    const events = new EventSource(`${API_BASE}/venues/${venueId}/events`);
    let dropped = false;
    const refresh = () => void client.invalidateQueries({ queryKey: ["desk", venueId] });
    events.addEventListener("open", () => {
      setConnected(true);
      if (dropped) refresh();
      dropped = false;
    });
    events.addEventListener("error", () => {
      setConnected(false);
      dropped = true;
    });
    events.addEventListener("slot_changed", refresh);
    return () => {
      events.close();
      setConnected(false);
    };
  }, [venueId, client]);
  return connected;
}

export function useDebounced<T>(value: T, ms = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return settled;
}

/** "+919811100042" → "+91 98111 00042"; masked numbers come formatted already. */
export function formatPhone(phone: string): string {
  const india = /^\+91(\d{5})(\d{5})$/.exec(phone);
  return india ? `+91 ${india[1]} ${india[2]}` : phone;
}
