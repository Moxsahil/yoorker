import { useQuery } from "@tanstack/react-query";
import { CheckIcon, UserRoundCheckIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { Segmented } from "@/kit/ui-patterns/segmented";
import { api, ApiError } from "@/lib/api";
import { useCreateDeskBooking, useCustomerLookup, useDeskSlots } from "@/lib/bookings";
import { addDays } from "@/lib/period";
import { cn } from "@/lib/utils";
import {
  clockMinute,
  dayLabel,
  inr,
  lengthLabel,
  operatingDate,
  wallTimeAt,
  type Court,
  type CourtSchedule,
  type DeskSlot,
  type PaymentMode,
} from "@/lib/yoorker";

export interface BookingPrefill {
  courtId: string;
  at: { date: string; start: string } | null;
}

const MODES: { value: PaymentMode; label: string }[] = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "CARD", label: "Card" },
];

const clock12 = (time: string) => {
  const h = Number(time.slice(0, 2));
  return `${h % 12 || 12}:${time.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
};

const newKey = () => `desk-${crypto.randomUUID()}`;

function Chip({
  selected,
  disabled,
  onClick,
  children,
  className,
}: {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex min-h-9 items-center justify-center gap-1 rounded-lg border px-3 py-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "hover:border-primary/60 hover:bg-primary/5",
        disabled &&
          "cursor-not-allowed border-transparent bg-muted/50 text-muted-foreground/60 line-through hover:border-transparent hover:bg-muted/50",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function NewBookingDialog({
  open,
  onOpenChange,
  venueId,
  courts,
  today,
  prefill,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  venueId: string | undefined;
  courts: Court[];
  today: string;
  prefill: BookingPrefill | null;
}) {
  const active = useMemo(() => courts.filter((c) => c.isActive), [courts]);

  const [source, setSource] = useState<"WALK_IN" | "PHONE">("WALK_IN");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [courtId, setCourtId] = useState(prefill?.courtId ?? active[0]?.id ?? "");
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [length, setLength] = useState<string | null>(null);
  const [start, setStart] = useState<string | null>(null);
  const [wanted, setWanted] = useState(prefill?.at ?? null);
  const [paid, setPaid] = useState(true);
  const [mode, setMode] = useState<PaymentMode>("CASH");
  const [discount, setDiscount] = useState("");
  const [tried, setTried] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [key, setKey] = useState(newKey);

  const court = active.find((c) => c.id === courtId) ?? active[0];
  const schedule = useQuery({
    queryKey: ["schedule", court?.id],
    queryFn: () => api<CourtSchedule>(`/courts/${court!.id}/schedule`),
    enabled: open && Boolean(court),
  });
  const hours = schedule.data;
  const first = hours ? operatingDate(hours.days, wallTimeAt(hours.timezone)) : today;
  const dates = Array.from({ length: 7 }, (_, i) => addDays(first, i));
  const date =
    pickedDate && dates.includes(pickedDate)
      ? pickedDate
      : prefill?.at && hours
        ? operatingDate(hours.days, {
            date: prefill.at.date,
            minute: clockMinute(prefill.at.start),
          })
        : first;
  const durations = hours?.durations ?? [];
  const chosen =
    durations.find((d) => `${d.minutes}|${d.sport ?? ""}` === length) ?? durations[0] ?? null;
  const slots = useDeskSlots(
    open ? venueId : undefined,
    court && chosen
      ? { courtId: court.id, date, minutes: chosen.minutes, sport: chosen.sport }
      : null,
  );
  const shown = slots.data?.slots ?? [];
  const bookable = (s: DeskSlot) => s.status === "FREE" && s.pricePaise !== null;
  const free = shown.filter(bookable);
  const suggested = (free.filter((s) => s.started).at(-1) ?? free[0])?.startsAt ?? null;
  if (wanted && slots.data) {
    const timezone = slots.data.timezone;
    const target = `${wanted.date} ${wanted.start}`;
    const wall = (s: DeskSlot) => `${wallTimeAt(timezone, Date.parse(s.startsAt)).date} ${s.start}`;
    const match = shown.find((s) => wall(s) === target) ?? free.find((s) => wall(s) > target);
    setWanted(null);
    setStart(match?.startsAt ?? suggested);
  } else if (start === null && suggested !== null) setStart(suggested);
  const current = shown.find((s) => s.startsAt === start);
  const picked = current && bookable(current) ? current : null;

  const digits = phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  const phoneValid = /^[6-9]\d{9}$/.test(digits);
  const lookup = useCustomerLookup(open ? venueId : undefined, phoneValid ? digits : "");
  const returning = lookup.data && lookup.data.bookings > 0 ? lookup.data : null;
  const shownName = !nameTouched && returning?.name ? returning.name : name;

  const listPrice = picked?.pricePaise ?? null;
  const discountRupees = Number(discount.replace(/[^\d]/g, "")) || 0;
  const discountPaise = discountRupees * 100;
  const total = listPrice !== null ? listPrice - discountPaise : null;

  const create = useCreateDeskBooking(venueId);
  const nameError = tried && !shownName.trim() ? "Enter the player's name." : null;
  const phoneError =
    tried && phone.trim() && !phoneValid
      ? "Enter a 10-digit mobile number, or leave it empty."
      : null;
  const slotError =
    current && !picked && !serverError
      ? `${clock12(current.start)} isn't free any more. Pick another time.`
      : slots.data && shown.length > 0 && suggested === null
        ? "Every time left on this day is taken. Try another date or court."
        : tried && !picked
          ? "Pick a start time."
          : null;
  const discountError =
    listPrice !== null && discountPaise > listPrice ? "The discount is more than the price." : null;

  const reset = () => {
    setSource("WALK_IN");
    setPhone("");
    setName("");
    setNameTouched(false);
    setPickedDate(null);
    setStart(null);
    setWanted(prefill?.at ?? null);
    setLength(null);
    setPaid(true);
    setMode("CASH");
    setDiscount("");
    setTried(false);
    setServerError(null);
    setKey(newKey());
  };

  const close = () => {
    reset();
    onOpenChange(false);
  };

  const save = async () => {
    setTried(true);
    setServerError(null);
    if (!court || !chosen || !picked || !shownName.trim() || phoneError || discountError) return;
    try {
      const booking = await create.mutateAsync({
        courtId: court.id,
        date,
        startsAt: picked.startsAt,
        minutes: chosen.minutes,
        ...(chosen.sport ? { sport: chosen.sport } : {}),
        source,
        playerName: shownName.trim(),
        playerPhone: phoneValid ? digits : null,
        discountPaise,
        paid,
        paymentMode: paid ? mode : null,
        idempotencyKey: key,
      });
      toast.add({
        type: "success",
        title: `Booked ${booking.courtName} for ${booking.player.name}`,
        description: `${booking.date === today ? "Today" : dayLabel(booking.date)}, ${clock12(booking.start)}–${clock12(booking.end)} · ${inr(booking.pricePaise)} ${booking.paymentStatus === "PAID" ? "paid" : "to collect"}${booking.checkedInAt ? " · checked in" : ""}`,
      });
      close();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setKey(newKey());
        void slots.refetch();
      }
      setServerError((error as Error).message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New booking</DialogTitle>
          <DialogDescription>
            A walk-in or a phone call. It’s confirmed straight away and shows on the venue page.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="flex flex-col gap-5 pb-1">
          <Segmented<"WALK_IN" | "PHONE">
            aria-label="How they booked"
            className="w-full"
            value={source}
            onChange={setSource}
            options={[
              { value: "WALK_IN", label: "Walk-in" },
              { value: "PHONE", label: "Phone call" },
            ]}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="nb-phone">Mobile number</Label>
              <div className="flex">
                <span className="flex items-center rounded-s-md border border-e-0 bg-muted px-2.5 font-mono text-sm text-muted-foreground">
                  +91
                </span>
                <Input
                  id="nb-phone"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="10-digit number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="rounded-s-none font-mono tabular-nums"
                  aria-invalid={Boolean(phoneError)}
                />
              </div>
              {phoneError ? (
                <p className="text-xs text-destructive">{phoneError}</p>
              ) : returning ? (
                <p className="flex items-center gap-1.5 text-xs text-success">
                  <UserRoundCheckIcon className="size-3.5" />
                  Returning player · {returning.bookings}{" "}
                  {returning.bookings === 1 ? "booking" : "bookings"}
                  {returning.lastPlayedOn ? ` · last ${dayLabel(returning.lastPlayedOn)}` : ""}
                </p>
              ) : lookup.isFetching ? (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Spinner className="size-3" /> Looking up…
                </p>
              ) : null}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="nb-name">Player name</Label>
              <Input
                id="nb-name"
                autoComplete="off"
                placeholder="Name or team"
                value={shownName}
                onChange={(e) => {
                  setNameTouched(true);
                  setName(e.target.value);
                }}
                aria-invalid={Boolean(nameError)}
              />
              {nameError && <p className="text-xs text-destructive">{nameError}</p>}
            </div>
          </div>

          {active.length > 1 && (
            <div className="flex flex-col gap-2">
              <Label>Court</Label>
              <div className="flex flex-wrap gap-1.5">
                {active.map((c) => (
                  <Chip
                    key={c.id}
                    selected={c.id === court?.id}
                    onClick={() => {
                      setCourtId(c.id);
                      setLength(null);
                      setStart(null);
                    }}
                  >
                    {c.name}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label>Date</Label>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              {dates.map((d) => (
                <Chip
                  key={d}
                  selected={d === date}
                  onClick={() => {
                    setPickedDate(d);
                    setStart(null);
                    setWanted(null);
                  }}
                  className="flex-col gap-0 px-1 leading-tight"
                >
                  <span className="text-[11px] opacity-80">
                    {d === today
                      ? "Today"
                      : d < today
                        ? "Tonight"
                        : d === addDays(today, 1)
                          ? "Tmrw"
                          : dayLabel(d).split(",")[0]}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">{Number(d.slice(8))}</span>
                </Chip>
              ))}
            </div>
          </div>

          {durations.length > 1 && (
            <div className="flex flex-col gap-2">
              <Label>Length</Label>
              <div className="flex flex-wrap gap-1.5">
                {durations.map((d) => {
                  const value = `${d.minutes}|${d.sport ?? ""}`;
                  return (
                    <Chip
                      key={value}
                      selected={
                        chosen !== null && value === `${chosen.minutes}|${chosen.sport ?? ""}`
                      }
                      onClick={() => {
                        setLength(value);
                        setStart(null);
                      }}
                    >
                      {d.label ? `${d.label} · ` : ""}
                      {lengthLabel(d.minutes)}
                    </Chip>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <Label>Start time</Label>
              <span className="text-xs text-muted-foreground">Crossed out means taken</span>
            </div>
            {schedule.isSuccess && durations.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">
                This court has no booking lengths yet. Add them in Availability &amp; pricing.
              </p>
            ) : slots.isError ? (
              <p className="rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">
                {(slots.error as Error).message}
              </p>
            ) : !slots.data ? (
              <div className="h-24 animate-pulse rounded-lg bg-muted" />
            ) : shown.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">
                No start times left on this day. Try another date or court.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                {shown.map((slot) => (
                  <Chip
                    key={slot.startsAt}
                    selected={picked?.startsAt === slot.startsAt}
                    disabled={!bookable(slot)}
                    onClick={() => {
                      setStart(slot.startsAt);
                      setServerError(null);
                    }}
                    className="flex-col gap-0 px-1 leading-tight"
                  >
                    <span className="font-mono text-sm tabular-nums">{clock12(slot.start)}</span>
                    {slot.started && bookable(slot) && (
                      <span className="text-[10px] font-medium opacity-80">Now</span>
                    )}
                  </Chip>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 rounded-lg bg-muted/50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Segmented<"paid" | "later">
                aria-label="Payment"
                className="w-auto shrink-0"
                value={paid ? "paid" : "later"}
                onChange={(next) => setPaid(next === "paid")}
                options={[
                  { value: "paid", label: "Paid now" },
                  { value: "later", label: "Pay later" },
                ]}
              />
              {paid && (
                <div className="flex gap-1.5" role="group" aria-label="Paid by">
                  {MODES.map((m) => (
                    <Chip
                      key={m.value}
                      selected={mode === m.value}
                      onClick={() => setMode(m.value)}
                    >
                      {mode === m.value && <CheckIcon className="size-3.5" />}
                      {m.label}
                    </Chip>
                  ))}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Label htmlFor="nb-discount" className="me-1">
                Discount
              </Label>
              <div className="flex w-28">
                <span className="flex items-center rounded-s-md border border-e-0 bg-background px-2 text-sm text-muted-foreground">
                  ₹
                </span>
                <Input
                  id="nb-discount"
                  inputMode="numeric"
                  placeholder="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value.replace(/[^\d]/g, ""))}
                  className="h-8 rounded-s-none font-mono tabular-nums"
                  aria-invalid={Boolean(discountError)}
                />
              </div>
              {[100, 200].map((rupees) => (
                <Button
                  key={rupees}
                  variant="outline"
                  size="sm"
                  onClick={() => setDiscount(String(rupees))}
                >
                  ₹{rupees}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                disabled={listPrice === null}
                onClick={() => setDiscount(String(Math.floor((listPrice ?? 0) / 1000)))}
              >
                10%
              </Button>
              {discount && (
                <Button variant="ghost" size="sm" onClick={() => setDiscount("")}>
                  Clear
                </Button>
              )}
            </div>
            {discountError && <p className="text-xs text-destructive">{discountError}</p>}
            <div className="flex items-end justify-between gap-3 border-t pt-3">
              <span className="text-xs text-muted-foreground">
                {picked && chosen
                  ? `${court?.name} · ${clock12(picked.start)}–${clock12(picked.end)} · ${lengthLabel(chosen.minutes)}${picked.ruleName ? ` · ${picked.ruleName}` : ""}`
                  : "Pick a start time to see the price"}
                {discountPaise > 0 && listPrice !== null && (
                  <span className="block">
                    {inr(listPrice)} less {inr(discountPaise)} discount
                  </span>
                )}
              </span>
              <span className="font-mono text-xl font-semibold tabular-nums">
                {total !== null ? inr(Math.max(total, 0)) : "—"}
              </span>
            </div>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button onClick={() => void save()} disabled={create.isPending}>
            {create.isPending && <Spinner data-icon="inline-start" />}
            {total !== null ? `Add booking · ${inr(Math.max(total, 0))}` : "Add booking"}
          </Button>
          {(serverError ?? slotError) && (
            <p
              role="alert"
              className="text-sm text-destructive sm:order-first sm:mr-auto sm:self-center"
            >
              {serverError ?? slotError}
            </p>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
