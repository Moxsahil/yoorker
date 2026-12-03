import { ClockIcon, CopyIcon, PhoneIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { StatusBadge } from "@/kit/ui-patterns/status-badge";
import { formatPhone } from "@/lib/bookings";
import { SPORT_LABEL, dayLabel, inr, lengthLabel, type DeskBooking } from "@/lib/yoorker";

import { BOOKING, PAYMENT, SOURCE, bookingBadge } from "./booking-labels";
import { GateActions } from "./gate-actions";

const clock12 = (time: string) => {
  const h = Number(time.slice(0, 2));
  return `${h % 12 || 12}:${time.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
};

const stamp = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleString("en-IN", {
    timeZone,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

const PAID_BY = { CASH: "Cash", UPI: "UPI", CARD: "Card" } as const;

function priceNote(b: DeskBooking): string {
  if (b.priceSource === "PACKAGE") return "Fixed price for this length";
  if (b.priceSource === "BOOKING_RULE") return b.priceRuleName ?? "Price rule";
  return b.priceRuleName ? `Hourly · ${b.priceRuleName}` : "Hourly price";
}

export function BookingDetails({
  booking,
  venueId,
  timezone,
  today,
  onClose,
  onChanged,
}: {
  booking: DeskBooking | null;
  venueId: string | undefined;
  timezone: string;
  today: string;
  onClose: () => void;
  onChanged?: (booking: DeskBooking) => void;
}) {
  const mobile = useIsMobile();
  const b = booking;
  return (
    <Sheet open={b !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={mobile ? "bottom" : "right"}
        className={mobile ? "max-h-[85dvh] rounded-t-2xl" : "w-full sm:max-w-md"}
      >
        {b && (
          <>
            <SheetHeader className="gap-2 pe-12">
              <SheetTitle className="text-lg">{b.player.name ?? "Player"}</SheetTitle>
              <SheetDescription className="flex items-center gap-1.5 font-mono text-xs">
                {b.reference}
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Copy booking ID"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(b.reference);
                      toast.add({ type: "success", title: "Booking ID copied" });
                    } catch {
                      // Clipboard blocked; the ID is still on screen to read out.
                    }
                  }}
                >
                  <CopyIcon />
                </Button>
              </SheetDescription>
              <div className="flex flex-wrap gap-2">
                <StatusBadge tone={bookingBadge(b).tone}>{bookingBadge(b).label}</StatusBadge>
                <StatusBadge tone={PAYMENT[b.paymentStatus].tone}>
                  {PAYMENT[b.paymentStatus].label}
                </StatusBadge>
              </div>
            </SheetHeader>

            <ScrollArea className="min-h-0 flex-1">
              <div className="flex flex-col gap-5 px-4 pb-6">
                {b.status === "HELD" && b.holdExpiresAt && (
                  <p className="flex items-start gap-2 rounded-lg bg-warning/10 p-3 text-sm text-warning-foreground">
                    <ClockIcon className="mt-0.5 size-4 shrink-0 text-warning" />
                    The player is paying now. If they don’t pay by{" "}
                    {stamp(b.holdExpiresAt, timezone).split(", ").at(-1)}, the slot frees up.
                  </p>
                )}
                <GateActions
                  key={b.id}
                  booking={b}
                  venueId={venueId}
                  timezone={timezone}
                  onChanged={onChanged}
                />
                <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-3 text-sm">
                  <dt className="text-muted-foreground">Court</dt>
                  <dd className="font-medium">
                    {b.courtName}{" "}
                    <span className="font-normal text-muted-foreground">
                      · {SPORT_LABEL[b.sport]}
                    </span>
                  </dd>
                  <dt className="text-muted-foreground">Date</dt>
                  <dd>{b.date === today ? "Today" : dayLabel(b.date)}</dd>
                  <dt className="text-muted-foreground">Time</dt>
                  <dd className="tabular-nums">
                    {clock12(b.start)} – {clock12(b.end)}{" "}
                    <span className="text-muted-foreground">· {lengthLabel(b.minutes)}</span>
                  </dd>
                  <dt className="text-muted-foreground">Phone</dt>
                  <dd>
                    {!b.player.phone ? (
                      <span className="text-muted-foreground">Not given</span>
                    ) : b.player.phoneMasked ? (
                      <span
                        className="font-mono tabular-nums"
                        title="Only owners and managers see full numbers"
                      >
                        {b.player.phone}
                      </span>
                    ) : (
                      <a
                        href={`tel:${b.player.phone}`}
                        className="inline-flex items-center gap-1.5 font-mono tabular-nums text-primary hover:underline"
                      >
                        <PhoneIcon className="size-3.5" />
                        {formatPhone(b.player.phone)}
                      </a>
                    )}
                  </dd>
                  <dt className="text-muted-foreground">Booked</dt>
                  <dd>{SOURCE[b.source]}</dd>
                  <dt className="text-muted-foreground">Amount</dt>
                  <dd>
                    <span className="font-mono font-medium tabular-nums">{inr(b.pricePaise)}</span>
                    <span className="block text-xs text-muted-foreground">
                      {priceNote(b)}
                      {b.discountPaise > 0 &&
                        ` · ${inr(b.pricePaise + b.discountPaise)} less ${inr(b.discountPaise)} discount`}
                    </span>
                  </dd>
                  {b.paymentMode && (
                    <>
                      <dt className="text-muted-foreground">Paid by</dt>
                      <dd>{PAID_BY[b.paymentMode]}</dd>
                    </>
                  )}
                </dl>

                <div className="flex flex-col gap-2 border-t pt-4 text-xs text-muted-foreground">
                  <span>Created {stamp(b.createdAt, timezone)}</span>
                  {b.checkedInAt && (
                    <span>
                      Checked in {stamp(b.checkedInAt, timezone)}
                      {b.checkedInBy ? ` by ${b.checkedInBy}` : ""}
                    </span>
                  )}
                  {b.statusChangedAt !== b.createdAt && (
                    <span>
                      {BOOKING[b.status].label} {stamp(b.statusChangedAt, timezone)}
                    </span>
                  )}
                </div>
              </div>
            </ScrollArea>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
