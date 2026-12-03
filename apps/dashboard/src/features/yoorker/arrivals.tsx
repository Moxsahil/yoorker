import { CircleCheckIcon, UserXIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Segmented } from "@/kit/ui-patterns/segmented";
import { StatusBadge } from "@/kit/ui-patterns/status-badge";
import { Widget, WidgetHeader } from "@/kit/widgets/widget";
import { useArrivals } from "@/lib/bookings";
import { inr, lengthLabel, type DeskBooking } from "@/lib/yoorker";

import { BookingDetails } from "./booking-details";
import { SOURCE, bookingBadge } from "./booking-labels";
import {
  CHECK_IN_EARLY_MINUTES,
  NoShowDialog,
  gateState,
  timeIn,
  useNow,
  useRunGate,
} from "./gate-actions";

type Filter = "due" | "in" | "all";

const lateBy = (b: DeskBooking, now: number) => {
  const minutes = Math.floor((now - Date.parse(b.startsAt)) / 60_000);
  return minutes < 60 ? `${minutes} min late` : `${Math.floor(minutes / 60)} h late`;
};

function Row({
  booking: b,
  now,
  timezone,
  busy,
  disabled,
  onOpen,
  onCheckIn,
  onNoShow,
}: {
  booking: DeskBooking;
  now: number;
  timezone: string;
  busy: boolean;
  disabled: boolean;
  onOpen: () => void;
  onCheckIn: () => void;
  onNoShow: () => void;
}) {
  const state = gateState(b, now);
  const collect = b.paymentStatus === "NOT_PAID" && b.source !== "ONLINE";
  const badge = bookingBadge(b);
  return (
    <li className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 px-(--card-spacing) py-3">
      <button
        type="button"
        onClick={onOpen}
        className="col-span-2 grid grid-cols-subgrid items-center gap-3 rounded-md text-start focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="flex flex-col">
          <span className="font-mono text-sm font-medium tabular-nums">
            {timeIn(b.startsAt, timezone)}
          </span>
          <span className="truncate text-xs text-muted-foreground">{b.courtName}</span>
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{b.player.name ?? "Player"}</span>
          <span className="truncate text-xs text-muted-foreground">
            {lengthLabel(b.minutes)} · {SOURCE[b.source]}
            {collect && (
              <span className="text-warning-foreground"> · {inr(b.pricePaise)} to collect</span>
            )}
            {state === "late" && <span className="text-destructive"> · {lateBy(b, now)}</span>}
          </span>
        </span>
      </button>
      <span className="flex items-center justify-end gap-1.5">
        {state === "arriving" || state === "late" ? (
          <>
            {state === "late" && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Mark ${b.player.name ?? "player"} as a no-show`}
                title="Mark no-show"
                disabled={disabled}
                onClick={onNoShow}
              >
                <UserXIcon />
              </Button>
            )}
            <Button size="sm" disabled={disabled} onClick={collect ? onOpen : onCheckIn}>
              {busy ? <Spinner data-icon="inline-start" /> : null}
              Check in
            </Button>
          </>
        ) : state === "early" ? (
          <span className="text-xs text-muted-foreground">
            From{" "}
            {timeIn(
              new Date(Date.parse(b.startsAt) - CHECK_IN_EARLY_MINUTES * 60_000).toISOString(),
              timezone,
            )}
          </span>
        ) : state === "in" ? (
          <StatusBadge tone="success" dot={false}>
            <CircleCheckIcon className="size-3" aria-hidden />
            <span className="sr-only">Checked in at</span>
            {timeIn(b.checkedInAt!, timezone)}
          </StatusBadge>
        ) : state === "ended" ? (
          <Button size="sm" variant="outline" onClick={onOpen}>
            Did they play?
          </Button>
        ) : (
          <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
        )}
      </span>
    </li>
  );
}

export function ArrivalsWidget({ venueId }: { venueId: string | undefined }) {
  const arrivals = useArrivals(venueId);
  const now = useNow(15_000);
  const [filter, setFilter] = useState<Filter>("due");
  const [open, setOpen] = useState<DeskBooking | null>(null);
  const [noShow, setNoShow] = useState<DeskBooking | null>(null);
  const { run, pending, variables } = useRunGate(venueId);

  const data = arrivals.data;
  const timezone = data?.timezone ?? "Asia/Kolkata";
  const all = data?.bookings ?? [];
  const due = all.filter((b) => {
    const s = gateState(b, now);
    return s === "early" || s === "arriving" || s === "late";
  });
  const checkedIn = all.filter((b) => b.checkedInAt);
  const shownRows = filter === "due" ? due : filter === "in" ? checkedIn : all;
  const fresh = open ? (all.find((b) => b.id === open.id) ?? open) : null;

  return (
    <Widget>
      <WidgetHeader
        className="flex-wrap gap-y-3"
        title={
          <span className="flex flex-col">
            Arrivals today
            <span className="text-sm font-normal text-muted-foreground">
              {data
                ? `${due.length} to arrive · ${checkedIn.length} checked in · ${all.length} booked`
                : "Who is coming in today"}
            </span>
          </span>
        }
        action={
          <Segmented<Filter>
            aria-label="Show"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "due", label: "To arrive" },
              { value: "in", label: "Checked in" },
              { value: "all", label: "All" },
            ]}
          />
        }
      />
      {arrivals.isError ? (
        <p className="px-(--card-spacing) py-6 text-sm text-muted-foreground">
          {(arrivals.error as Error).message}
        </p>
      ) : !data ? (
        <div className="flex flex-col gap-2 px-(--card-spacing)">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-12 rounded-lg" />
          ))}
        </div>
      ) : shownRows.length === 0 ? (
        <p className="px-(--card-spacing) py-6 text-center text-sm text-muted-foreground">
          {filter === "due"
            ? all.length === 0
              ? "No bookings today yet."
              : "Everyone booked so far has arrived or finished."
            : filter === "in"
              ? "Nobody has checked in yet today."
              : "No bookings today yet."}
        </p>
      ) : (
        <ul className="divide-y divide-border/60">
          {shownRows.map((b) => (
            <Row
              key={b.id}
              booking={b}
              now={now}
              timezone={timezone}
              busy={pending && variables?.bookingId === b.id}
              disabled={pending}
              onOpen={() => setOpen(b)}
              onCheckIn={() => void run(b, { kind: "check-in", paymentMode: null })}
              onNoShow={() => setNoShow(b)}
            />
          ))}
        </ul>
      )}

      <NoShowDialog
        booking={noShow}
        pending={pending && variables?.action.kind === "no-show"}
        onClose={() => setNoShow(null)}
        onConfirm={async () => {
          if (noShow) await run(noShow, { kind: "no-show" });
          setNoShow(null);
        }}
      />
      <BookingDetails
        booking={fresh}
        venueId={venueId}
        timezone={timezone}
        today={data?.date ?? ""}
        onClose={() => setOpen(null)}
        onChanged={setOpen}
      />
    </Widget>
  );
}
