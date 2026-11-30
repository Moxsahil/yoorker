import type { Tone } from "@/kit/ui-patterns/status-badge";
import type { BookingSource, BookingStatus, PaymentStatus } from "@/lib/yoorker";

export const BOOKING: Record<BookingStatus, { label: string; tone: Tone }> = {
  HELD: { label: "Being booked", tone: "warning" },
  CONFIRMED: { label: "Confirmed", tone: "info" },
  COMPLETED: { label: "Completed", tone: "success" },
  CANCELLED: { label: "Cancelled", tone: "muted" },
  NO_SHOW: { label: "No-show", tone: "danger" },
};

export const PAYMENT: Record<PaymentStatus, { label: string; tone: Tone }> = {
  PAID: { label: "Paid", tone: "success" },
  NOT_PAID: { label: "Not paid", tone: "warning" },
  REFUNDED: { label: "Refunded", tone: "muted" },
};

export const SOURCE: Record<BookingSource, string> = {
  ONLINE: "Online",
  WALK_IN: "Walk-in",
  PHONE: "Phone",
};
