import {
  CalendarCheckIcon,
  CalendarDaysIcon,
  ListIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { parseAsIsoDate, parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/kit/ui-patterns/page-header";
import { Segmented } from "@/kit/ui-patterns/segmented";
import { StatusBadge } from "@/kit/ui-patterns/status-badge";
import { Widget, WidgetHeader } from "@/kit/widgets/widget";
import { ApiError } from "@/lib/api";
import {
  formatPhone,
  useBookingCalendar,
  useBookingList,
  useDebounced,
  useLiveBookings,
} from "@/lib/bookings";
import { useCurrentVenue } from "@/lib/session";
import { cn } from "@/lib/utils";
import { dayLabel, inr, lengthLabel, todayAt, type DeskBooking } from "@/lib/yoorker";

import { BOOKING, PAYMENT, SOURCE, bookingBadge } from "./booking-labels";
import { BookingDetails } from "./booking-details";
import { BookingsCalendar, mondayOf, type CalendarMode } from "./bookings-calendar";
import { NewBookingDialog, type BookingPrefill } from "./new-booking";
import { BookingsSkeleton } from "./page-skeletons";

const LAYOUTS = ["list", "calendar"] as const;
const VIEWS = ["today", "upcoming", "past"] as const;
const MODES = ["day", "week"] as const;
const STATUSES = ["CONFIRMED", "HELD", "COMPLETED", "NO_SHOW", "CANCELLED"] as const;
const PAYMENTS = ["PAID", "NOT_PAID", "REFUNDED"] as const;

const clock12 = (time: string) => {
  const h = Number(time.slice(0, 2));
  return `${h % 12 || 12}:${time.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
};

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

function LiveBadge({ connected }: { connected: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
        connected ? "bg-success/10 text-success" : "bg-muted text-muted-foreground",
      )}
      title={connected ? "Bookings update by themselves" : "Reconnecting to live updates"}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          connected ? "animate-pulse bg-success" : "bg-muted-foreground",
        )}
      />
      {connected ? "Live" : "Connecting"}
    </span>
  );
}

function PhoneText({ booking }: { booking: DeskBooking }) {
  const phone = booking.player.phone;
  if (!phone) return <span className="text-muted-foreground">—</span>;
  if (booking.player.phoneMasked) {
    return <span className="font-mono text-sm whitespace-nowrap tabular-nums">{phone}</span>;
  }
  return (
    <a
      href={`tel:${phone}`}
      onClick={(e) => e.stopPropagation()}
      className="font-mono text-sm whitespace-nowrap tabular-nums hover:text-primary hover:underline"
    >
      {formatPhone(phone)}
    </a>
  );
}

export function BookingsPage() {
  const { venue, courts, loading } = useCurrentVenue();
  const timezone = venue?.timezone ?? "Asia/Kolkata";
  const today = todayAt(timezone);

  const [layout, setLayout] = useQueryState(
    "layout",
    parseAsStringLiteral(LAYOUTS).withDefault("list"),
  );
  const [when, setWhen] = useQueryState("when", parseAsStringLiteral(VIEWS).withDefault("today"));
  const [mode, setMode] = useQueryState("range", parseAsStringLiteral(MODES).withDefault("day"));
  const [date, setDate] = useQueryState("date", parseAsIsoDate);
  const [courtId, setCourtId] = useQueryState("court", parseAsString);
  const [status, setStatus] = useQueryState("status", parseAsStringLiteral(STATUSES));
  const [payment, setPayment] = useQueryState("payment", parseAsStringLiteral(PAYMENTS));
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const q = useDebounced(search);
  const [open, setOpen] = useState<DeskBooking | null>(null);
  const [creating, setCreating] = useState<BookingPrefill | null | false>(false);

  const anchor = date ? isoDate(date) : today;
  const calendarFrom = mode === "week" ? mondayOf(anchor) : anchor;
  const connected = useLiveBookings(venue?.id);
  const calendar = useBookingCalendar(
    layout === "calendar" ? venue?.id : undefined,
    calendarFrom,
    mode === "week" ? 7 : 1,
  );
  const list = useBookingList(layout === "list" ? venue?.id : undefined, {
    when,
    q,
    courtId,
    status,
    payment,
  });

  if (loading) return <BookingsSkeleton />;

  const rows = list.data?.pages.flatMap((page) => page.items) ?? [];
  const filtered = Boolean(q || courtId || status || payment);
  const failure = (layout === "list" ? list.error : calendar.error) as Error | null;
  const forbidden = failure instanceof ApiError && failure.status === 403;
  const shown = open
    ? ([...rows, ...(calendar.data?.bookings ?? [])].find((b) => b.id === open.id) ?? open)
    : null;

  const clearFilters = () => {
    void setCourtId(null);
    void setStatus(null);
    void setPayment(null);
    void setSearch(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Bookings"
        description="Every booking has two labels: what happened to the booking, and to the money."
        meta={<LiveBadge connected={connected} />}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {layout === "list" && (
              <Segmented<(typeof VIEWS)[number]>
                aria-label="Which bookings"
                className="w-auto shrink-0"
                value={when}
                onChange={(next) => void setWhen(next === "today" ? null : next)}
                options={[
                  { value: "today", label: "Today" },
                  { value: "upcoming", label: "Upcoming" },
                  { value: "past", label: "Past" },
                ]}
              />
            )}
            <Segmented<(typeof LAYOUTS)[number]>
              aria-label="Layout"
              className="w-auto shrink-0"
              value={layout}
              onChange={(next) => void setLayout(next === "list" ? null : next)}
              options={[
                { value: "list", label: "List", icon: ListIcon },
                { value: "calendar", label: "Calendar", icon: CalendarDaysIcon },
              ]}
            />
            <Button onClick={() => setCreating(null)} disabled={!venue || forbidden}>
              <PlusIcon data-icon="inline-start" />
              New booking
            </Button>
          </div>
        }
      />

      {forbidden ? (
        <Widget>
          <Empty>
            <EmptyHeader>
              <EmptyTitle>You don’t have access to bookings</EmptyTitle>
              <EmptyDescription>
                Ask the venue owner to turn on Bookings for you in Staff.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Widget>
      ) : failure && !(layout === "list" ? list.data : calendar.data) ? (
        <Widget>
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Couldn’t load bookings</EmptyTitle>
              <EmptyDescription>{failure.message}</EmptyDescription>
            </EmptyHeader>
            <Button
              variant="outline"
              onClick={() => void (layout === "list" ? list.refetch() : calendar.refetch())}
            >
              Try again
            </Button>
          </Empty>
        </Widget>
      ) : layout === "calendar" ? (
        <BookingsCalendar
          data={calendar.data}
          loading={calendar.isFetching}
          mode={mode}
          anchor={anchor}
          today={today}
          onMode={(next: CalendarMode) => void setMode(next === "day" ? null : next)}
          onAnchor={(next) => void setDate(next === today ? null : new Date(`${next}T00:00:00Z`))}
          onOpen={setOpen}
          onCreate={setCreating}
        />
      ) : (
        <Widget>
          <WidgetHeader
            title={
              <span className="flex items-center gap-2">
                {rows.length}
                {list.hasNextPage ? "+" : ""} {rows.length === 1 ? "booking" : "bookings"}
                {list.isFetching && !list.isFetchingNextPage && (
                  <Spinner className="size-3.5 text-muted-foreground" />
                )}
              </span>
            }
            icon={CalendarCheckIcon}
          />
          <div className="flex flex-wrap items-center gap-2 px-(--card-spacing)">
            <div className="relative min-w-0 flex-1 basis-60">
              <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search bookings"
                placeholder="Search name, phone or booking ID"
                value={search}
                onChange={(e) => void setSearch(e.target.value || null)}
                className="h-8 ps-8"
              />
            </div>
            <NativeSelect
              size="sm"
              aria-label="Court"
              value={courtId ?? ""}
              onChange={(e) => void setCourtId(e.target.value || null)}
            >
              <NativeSelectOption value="">All courts</NativeSelectOption>
              {courts.map((c) => (
                <NativeSelectOption key={c.id} value={c.id}>
                  {c.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              size="sm"
              aria-label="Booking status"
              value={status ?? ""}
              onChange={(e) =>
                void setStatus((e.target.value || null) as (typeof STATUSES)[number] | null)
              }
            >
              <NativeSelectOption value="">Any booking status</NativeSelectOption>
              {STATUSES.map((s) => (
                <NativeSelectOption key={s} value={s}>
                  {BOOKING[s].label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              size="sm"
              aria-label="Payment status"
              value={payment ?? ""}
              onChange={(e) =>
                void setPayment((e.target.value || null) as (typeof PAYMENTS)[number] | null)
              }
            >
              <NativeSelectOption value="">Any payment</NativeSelectOption>
              {PAYMENTS.map((p) => (
                <NativeSelectOption key={p} value={p}>
                  {PAYMENT[p].label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {filtered && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <XIcon data-icon="inline-start" />
                Clear
              </Button>
            )}
          </div>

          {!list.data ? (
            <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
              <Spinner className="me-2" /> Loading bookings…
            </div>
          ) : rows.length === 0 ? (
            <Empty className="py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CalendarCheckIcon />
                </EmptyMedia>
                <EmptyTitle>
                  {filtered
                    ? "No bookings match"
                    : when === "today"
                      ? "No bookings today"
                      : when === "upcoming"
                        ? "No upcoming bookings"
                        : "No past bookings yet"}
                </EmptyTitle>
                <EmptyDescription>
                  {filtered
                    ? "Try another name, number or booking ID, or clear the filters."
                    : "Bookings made online or at the desk show up here as they happen."}
                </EmptyDescription>
              </EmptyHeader>
              {filtered && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </Empty>
          ) : (
            <>
              <ul className="flex flex-col divide-y md:hidden">
                {rows.map((b) => (
                  <li key={b.id}>
                    <button
                      type="button"
                      onClick={() => setOpen(b)}
                      className="flex w-full flex-col gap-1.5 px-(--card-spacing) py-3 text-start hover:bg-muted/40"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium">{b.player.name ?? "Player"}</span>
                        <span className="font-mono text-sm tabular-nums">{inr(b.pricePaise)}</span>
                      </span>
                      <span className="text-sm text-muted-foreground tabular-nums">
                        {b.courtName} · {b.date === today ? "Today" : dayLabel(b.date)},{" "}
                        {clock12(b.start)} · {lengthLabel(b.minutes)}
                      </span>
                      <span className="flex flex-wrap gap-1.5">
                        <StatusBadge tone={bookingBadge(b).tone}>
                          {bookingBadge(b).label}
                        </StatusBadge>
                        <StatusBadge tone={PAYMENT[b.paymentStatus].tone}>
                          {PAYMENT[b.paymentStatus].label}
                        </StatusBadge>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto px-[calc(var(--card-spacing)-0.75rem)] md:block">
                <Table className="min-w-[60rem] table-fixed [&_td]:px-3 [&_td]:py-3 [&_td:first-child]:rounded-s-lg [&_td:last-child]:rounded-e-lg [&_th]:h-9 [&_th]:px-3">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[18%]">Player</TableHead>
                      <TableHead className="w-[15%]">Phone</TableHead>
                      <TableHead className="w-[12%]">Court</TableHead>
                      <TableHead className="w-[14%]">Date &amp; time</TableHead>
                      <TableHead className="w-[11%]">Booking</TableHead>
                      <TableHead className="w-[10%]">Payment</TableHead>
                      <TableHead className="w-[9%]">Source</TableHead>
                      <TableHead className="w-[11%] text-end">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((b) => (
                      <TableRow
                        key={b.id}
                        tabIndex={0}
                        onClick={() => setOpen(b)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setOpen(b);
                          }
                        }}
                        className="cursor-pointer border-border/60 hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
                      >
                        <TableCell>
                          <span className="block truncate font-medium">
                            {b.player.name ?? "Player"}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">
                            {b.reference}
                          </span>
                        </TableCell>
                        <TableCell>
                          <PhoneText booking={b} />
                        </TableCell>
                        <TableCell className="truncate">{b.courtName}</TableCell>
                        <TableCell>
                          <span className="block">
                            {b.date === today ? "Today" : dayLabel(b.date)}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            {clock12(b.start)} · {lengthLabel(b.minutes)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <StatusBadge tone={bookingBadge(b).tone}>
                            {bookingBadge(b).label}
                          </StatusBadge>
                        </TableCell>
                        <TableCell>
                          <StatusBadge tone={PAYMENT[b.paymentStatus].tone}>
                            {PAYMENT[b.paymentStatus].label}
                          </StatusBadge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{SOURCE[b.source]}</TableCell>
                        <TableCell className="text-end font-mono tabular-nums">
                          {inr(b.pricePaise)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {list.hasNextPage && (
                <div className="flex justify-center px-(--card-spacing)">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void list.fetchNextPage()}
                    disabled={list.isFetchingNextPage}
                  >
                    {list.isFetchingNextPage && <Spinner data-icon="inline-start" />}
                    Show more
                  </Button>
                </div>
              )}
            </>
          )}
        </Widget>
      )}

      <NewBookingDialog
        key={creating ? `${creating.courtId}|${creating.date}|${creating.start}` : "new"}
        open={creating !== false}
        onOpenChange={(next) => !next && setCreating(false)}
        venueId={venue?.id}
        courts={courts}
        today={today}
        prefill={creating || null}
      />

      <BookingDetails
        booking={shown}
        venueId={venue?.id}
        timezone={timezone}
        today={today}
        onClose={() => setOpen(null)}
        onChanged={setOpen}
      />
    </div>
  );
}
