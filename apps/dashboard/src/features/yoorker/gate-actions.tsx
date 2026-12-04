import { CircleCheckIcon, ClockIcon, UserXIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { Segmented } from "@/kit/ui-patterns/segmented";
import { useGateAction, type GateAction } from "@/lib/bookings";
import { cn } from "@/lib/utils";
import { inr, type DeskBooking, type PaymentMode } from "@/lib/yoorker";

export const CHECK_IN_EARLY_MINUTES = 60;

const PAID_BY: Record<PaymentMode, string> = { CASH: "cash", UPI: "UPI", CARD: "card" };

export const timeIn = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleTimeString("en-US", { timeZone, hour: "numeric", minute: "2-digit" });

export function useNow(everyMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}

export type GateState = "early" | "arriving" | "late" | "ended" | "in" | "done";

export function gateState(b: DeskBooking, now: number): GateState {
  if (b.status !== "CONFIRMED") return "done";
  if (b.checkedInAt) return "in";
  const start = Date.parse(b.startsAt);
  if (now >= Date.parse(b.endsAt)) return "ended";
  if (now >= start) return Date.parse(b.createdAt) >= start ? "arriving" : "late";
  return now >= start - CHECK_IN_EARLY_MINUTES * 60_000 ? "arriving" : "early";
}

export function useRunGate(venueId: string | undefined, onChanged?: (b: DeskBooking) => void) {
  const gate = useGateAction(venueId);
  const run = async (b: DeskBooking, action: GateAction) => {
    try {
      const updated = await gate.mutateAsync({ bookingId: b.id, action });
      onChanged?.(updated);
      const name = b.player.name ?? "The player";
      const title =
        action.kind === "check-in"
          ? `${name} checked in`
          : action.kind === "undo-check-in"
            ? `Check-in undone for ${name}`
            : action.kind === "complete"
              ? `${name}'s booking completed`
              : `${name} marked as a no-show`;
      toast.add({
        type: "success",
        title,
        description:
          action.kind === "check-in" && action.paymentMode
            ? `${inr(b.pricePaise)} paid by ${PAID_BY[action.paymentMode]}`
            : undefined,
      });
      return updated;
    } catch (error) {
      toast.add({ type: "error", title: (error as Error).message });
      return null;
    }
  };
  return { run, pending: gate.isPending, variables: gate.variables };
}

export function NoShowDialog({
  booking,
  pending,
  onConfirm,
  onClose,
}: {
  booking: DeskBooking | null;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={booking !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Mark {booking?.player.name ?? "this player"} as a no-show?</DialogTitle>
          <DialogDescription>
            This can&apos;t be undone. The booking stays on their record as missed, and the court
            stays free for a walk-in.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            Mark no-show
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function GateActions({
  booking: b,
  venueId,
  timezone,
  onChanged,
}: {
  booking: DeskBooking;
  venueId: string | undefined;
  timezone: string;
  onChanged?: (b: DeskBooking) => void;
}) {
  const now = useNow();
  const { run, pending, variables } = useRunGate(venueId, onChanged);
  const [collect, setCollect] = useState<PaymentMode | "LATER">("LATER");
  const [askNoShow, setAskNoShow] = useState(false);
  const state = gateState(b, now);
  if (state === "done") return null;

  const busy = (kind: GateAction["kind"]) => pending && variables?.action.kind === kind;
  const canCollect = b.paymentStatus === "NOT_PAID" && b.source !== "ONLINE";
  const mode = collect === "LATER" ? null : collect;
  const opensAt = new Date(Date.parse(b.startsAt) - CHECK_IN_EARLY_MINUTES * 60_000).toISOString();
  const started = state === "late" || state === "ended" || state === "in";
  const afterStart = now >= Date.parse(b.startsAt);

  return (
    <section
      aria-label="At the gate"
      className={cn(
        "flex flex-col gap-3 rounded-xl border p-3",
        state === "in" ? "border-success/30 bg-success/5" : "bg-muted/40",
      )}
    >
      {state === "in" ? (
        <p className="flex items-start gap-2 text-sm">
          <CircleCheckIcon className="mt-0.5 size-4 shrink-0 text-success" />
          <span>
            Checked in at {timeIn(b.checkedInAt!, timezone)}
            {b.checkedInBy ? ` by ${b.checkedInBy}` : ""}.
            <span className="block text-xs text-muted-foreground">
              Completes by itself at {timeIn(b.endsAt, timezone)}.
            </span>
          </span>
        </p>
      ) : state === "early" ? (
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <ClockIcon className="mt-0.5 size-4 shrink-0" />
          Check-in opens at {timeIn(opensAt, timezone)}, an hour before the start.
        </p>
      ) : state === "ended" ? (
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <ClockIcon className="mt-0.5 size-4 shrink-0" />
          This time is over and nobody checked in. Did they play?
        </p>
      ) : (
        <>
          {canCollect && (
            <div className="flex flex-col gap-2">
              <span className="text-sm">
                <span className="font-mono font-medium tabular-nums">{inr(b.pricePaise)}</span> to
                collect
              </span>
              <Segmented<PaymentMode | "LATER">
                aria-label="Paid at the gate"
                className="w-full"
                value={collect}
                onChange={setCollect}
                options={[
                  { value: "LATER", label: "Not yet" },
                  { value: "CASH", label: "Cash" },
                  { value: "UPI", label: "UPI" },
                  { value: "CARD", label: "Card" },
                ]}
              />
            </div>
          )}
          <Button
            className="w-full"
            disabled={pending}
            onClick={() => void run(b, { kind: "check-in", paymentMode: mode })}
          >
            {busy("check-in") ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <CircleCheckIcon data-icon="inline-start" />
            )}
            {mode ? `Check in · ${inr(b.pricePaise)} by ${PAID_BY[mode]}` : "Check in"}
          </Button>
        </>
      )}

      {started && (
        <div className="flex flex-wrap gap-2">
          {state === "in" ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => void run(b, { kind: "undo-check-in" })}
            >
              {busy("undo-check-in") && <Spinner data-icon="inline-start" />}
              Undo check-in
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => setAskNoShow(true)}
            >
              <UserXIcon data-icon="inline-start" />
              Mark no-show
            </Button>
          )}
          {afterStart && (
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => void run(b, { kind: "complete" })}
            >
              {busy("complete") && <Spinner data-icon="inline-start" />}
              Mark completed
            </Button>
          )}
        </div>
      )}

      <NoShowDialog
        booking={askNoShow ? b : null}
        pending={busy("no-show")}
        onClose={() => setAskNoShow(false)}
        onConfirm={async () => {
          await run(b, { kind: "no-show" });
          setAskNoShow(false);
        }}
      />
    </section>
  );
}
