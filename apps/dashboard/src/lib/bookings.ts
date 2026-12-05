import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { API_BASE, ApiError, api } from "./api";
import type {
  Arrivals,
  BookingCalendar,
  BookingList,
  BookingListView,
  BookingStatus,
  CustomerLookup,
  DeskBooking,
  DeskSlots,
  LiveBoard,
  NewDeskBooking,
  PaymentMode,
  PaymentStatus,
  Sport,
  VenueOverview,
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

export function useOverview(venueId: string | undefined, from: string, to: string) {
  return useQuery({
    queryKey: ["desk", venueId, "overview", from, to],
    queryFn: () => api<VenueOverview>(`/venues/${venueId}/overview?from=${from}&to=${to}`),
    enabled: Boolean(venueId),
    placeholderData: (previous, last) => (last?.queryKey[1] === venueId ? previous : undefined),
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: retryServerErrors,
  });
}

export function useDeskSlots(
  venueId: string | undefined,
  query: { courtId: string; date: string; minutes: number; sport: Sport | null } | null,
) {
  return useQuery({
    queryKey: ["desk", venueId, "slots", query],
    queryFn: () => {
      const params = new URLSearchParams({
        courtId: query!.courtId,
        date: query!.date,
        minutes: String(query!.minutes),
      });
      if (query!.sport) params.set("sport", query!.sport);
      return api<DeskSlots>(`/venues/${venueId}/bookings/slots?${params}`);
    },
    enabled: Boolean(venueId && query),
    retry: retryServerErrors,
  });
}

/** A returning player's name by their 10-digit mobile number; null until the number is complete. */
export function useCustomerLookup(venueId: string | undefined, digits: string) {
  const ready = /^[6-9]\d{9}$/.test(digits);
  return useQuery({
    queryKey: ["customer-lookup", venueId, digits],
    queryFn: () => api<CustomerLookup>(`/venues/${venueId}/customers/lookup?phone=${digits}`),
    enabled: Boolean(venueId) && ready,
    staleTime: 60_000,
    retry: false,
  });
}

export function useCreateDeskBooking(venueId: string | undefined) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NewDeskBooking) =>
      api<DeskBooking>(`/venues/${venueId}/bookings`, { body: input }),
    onSettled: () => client.invalidateQueries({ queryKey: ["desk", venueId] }),
  });
}

export function useArrivals(venueId: string | undefined) {
  return useQuery({
    queryKey: ["desk", venueId, "arrivals"],
    queryFn: () => api<Arrivals>(`/venues/${venueId}/arrivals`),
    enabled: Boolean(venueId),
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: retryServerErrors,
  });
}

export function useLiveBoard(venueId: string | undefined) {
  return useQuery({
    queryKey: ["desk", venueId, "live"],
    queryFn: () => api<LiveBoard>(`/venues/${venueId}/live`),
    enabled: Boolean(venueId),
    staleTime: 15_000,
    refetchInterval: 60_000,
    retry: retryServerErrors,
  });
}

export type GateAction =
  | { kind: "check-in"; paymentMode: PaymentMode | null }
  | { kind: "undo-check-in" }
  | { kind: "complete" }
  | { kind: "no-show" };

export function useGateAction(venueId: string | undefined) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId, action }: { bookingId: string; action: GateAction }) => {
      const base = `/venues/${venueId}/bookings/${bookingId}`;
      switch (action.kind) {
        case "check-in":
          return api<DeskBooking>(`${base}/check-in`, {
            body: { paymentMode: action.paymentMode },
          });
        case "undo-check-in":
          return api<DeskBooking>(`${base}/check-in`, { method: "DELETE" });
        default:
          return api<DeskBooking>(`${base}/${action.kind}`, { body: {} });
      }
    },
    onSettled: () => client.invalidateQueries({ queryKey: ["desk", venueId] }),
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
