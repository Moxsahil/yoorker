"use client";

import {
  SLOT_CHANGED,
  slotChangedSchema,
  type CourtSlots,
  type Slot,
  type VenuePage,
} from "@yoorker/contracts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon, type IconName } from "../../components/icon";
import { API_URL, getSlots } from "../../lib/api";
import {
  addDays,
  clock,
  dayLabels,
  lengthLabel,
  operatingDate,
  rupees,
  SPORT_NAMES,
  SURFACE_NAMES,
  todayIn,
  type WallTime,
} from "../../lib/format";

type Court = VenuePage["courts"][number];

export interface PickerStart {
  courtId: string;
  date: string;
  durationIndex: number;
  slots: CourtSlots | null;
}

const DAYS_SHOWN = 14;
const FLASH_MS = 1600;
const GROUPS: { name: string; icon: IconName; until: number }[] = [
  { name: "Morning", icon: "sunrise", until: 12 },
  { name: "Afternoon", icon: "sun", until: 17 },
  { name: "Evening", icon: "sunset", until: 21 },
  { name: "Night", icon: "moon", until: Infinity },
];

function groupSlots({ slots, date, timezone }: CourtSlots) {
  const groups = GROUPS.map((g) => ({ ...g, slots: [] as Slot[] }));
  for (const slot of slots) {
    const hour = Number(slot.start.slice(0, 2));
    const afterMidnight = todayIn(timezone, new Date(slot.startsAt)) > date;
    const group = afterMidnight ? groups[3]! : groups.find((g) => hour < g.until)!;
    group.slots.push(slot);
  }
  return groups.filter((g) => g.slots.length > 0);
}

function durationQuery(court: Court, index: number) {
  const duration = court.durations[Math.min(index, court.durations.length - 1)]!;
  return { minutes: duration.minutes, sport: duration.sport };
}

export function SlotPicker({
  venue,
  now,
  start,
}: {
  venue: VenuePage;
  now: WallTime;
  start: PickerStart;
}) {
  const today = now.date;
  const courts = useMemo(() => venue.courts.filter((c) => c.durations.length > 0), [venue.courts]);
  const [courtId, setCourtId] = useState(start.courtId);
  const [date, setDate] = useState(start.date);
  const [durationIndex, setDurationIndex] = useState(start.durationIndex);
  const [data, setData] = useState<CourtSlots | null>(start.slots);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [justTaken, setJustTaken] = useState<string | null>(null);
  const [flashing, setFlashing] = useState<Set<string>>(new Set());
  const [connected, setConnected] = useState(false);

  const court = courts.find((c) => c.id === courtId) ?? courts[0]!;
  const { minutes, sport } = durationQuery(court, durationIndex);
  const firstDate = operatingDate(court, now);
  const dates = useMemo(
    () => Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(firstDate, i)),
    [firstDate],
  );

  const current = useRef({ courtId, date, minutes, sport, data, selected });
  current.current = { courtId, date, minutes, sport, data, selected };

  const load = useCallback(async (signal?: AbortSignal) => {
    const q = current.current;
    try {
      const next = await getSlots(
        { courtId: q.courtId, date: q.date, minutes: q.minutes, sport: q.sport },
        { signal },
      );
      const before = new Map(
        (current.current.data?.slots ?? []).map((s) => [s.startsAt, s.status]),
      );
      const changed = next.slots.filter(
        (s) => before.has(s.startsAt) && before.get(s.startsAt) !== s.status,
      );
      setData(next);
      setFailed(false);
      if (
        changed.length > 0 &&
        current.current.data?.date === next.date &&
        current.current.data?.minutes === next.minutes
      ) {
        setFlashing(new Set(changed.map((s) => s.startsAt)));
        setTimeout(() => setFlashing(new Set()), FLASH_MS);
        const picked = current.current.selected;
        const lost = picked && changed.find((s) => s.startsAt === picked && s.status !== "FREE");
        if (lost) {
          setSelected(null);
          setJustTaken(clock(lost.start));
        }
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setFailed(true);
    }
  }, []);

  const firstLoad = useRef(true);
  useEffect(() => {
    if (firstLoad.current && start.slots) {
      firstLoad.current = false;
      return;
    }
    firstLoad.current = false;
    setData(null);
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [courtId, date, minutes, sport, load, start.slots]);

  useEffect(() => {
    const events = new EventSource(`${API_URL}/venues/${venue.id}/events`);
    let dropped = false;
    events.addEventListener("open", () => {
      setConnected(true);
      if (dropped) void load();
      dropped = false;
    });
    events.addEventListener("error", () => {
      setConnected(false);
      dropped = true;
    });
    events.addEventListener(SLOT_CHANGED, (message) => {
      const parsed = slotChangedSchema.safeParse(
        JSON.parse((message as MessageEvent<string>).data),
      );
      if (!parsed.success || parsed.data.courtId !== current.current.courtId) return;
      const slots = current.current.data?.slots ?? [];
      const from = Date.parse(parsed.data.from);
      const to = Date.parse(parsed.data.to);
      const first = slots[0];
      const last = slots.at(-1);
      if (first && last && (to <= Date.parse(first.startsAt) || from >= Date.parse(last.endsAt)))
        return;
      void load();
    });
    return () => events.close();
  }, [venue.id, load]);

  useEffect(() => {
    if (!justTaken) return;
    const t = setTimeout(() => setJustTaken(null), 6000);
    return () => clearTimeout(t);
  }, [justTaken]);

  const pick = (next: () => void) => {
    next();
    setSelected(null);
    setJustTaken(null);
  };

  const chosen = data?.slots.find((s) => s.startsAt === selected && s.status === "FREE") ?? null;
  const groups = useMemo(() => (data ? groupSlots(data) : []), [data]);

  return (
    <section className="card book" aria-labelledby="book-title">
      <div className="book-body">
        <div className="row between">
          <h2 id="book-title" className="h2">
            Book a slot
          </h2>
          <span
            className={connected ? "live" : "live off"}
            title={connected ? "Slots update by themselves" : "Reconnecting"}
          >
            <i />
            {connected ? "Live" : "Connecting"}
          </span>
        </div>

        {courts.length > 1 && (
          <>
            <div className="lbl">Choose a court</div>
            <div className="hscroll courts" role="group" aria-label="Court">
              {courts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="courtc"
                  aria-pressed={c.id === court.id}
                  onClick={() =>
                    pick(() => {
                      const next = operatingDate(c, now);
                      if (date === firstDate || date < next) setDate(next);
                      setCourtId(c.id);
                      setDurationIndex(0);
                    })
                  }
                >
                  <b>{c.name}</b>
                  <span>
                    {c.sports.map((s) => SPORT_NAMES[s]).join(", ")} · {SURFACE_NAMES[c.surface]}
                  </span>
                  {c.fromPricePerHourPaise !== null && (
                    <em>From {rupees(c.fromPricePerHourPaise)}/hr</em>
                  )}
                </button>
              ))}
            </div>
          </>
        )}

        <div className="lbl">
          Pick a date<span className="v">{dayLabels(date, today).short}</span>
        </div>
        <div className="hscroll dates" role="group" aria-label="Date">
          {dates.map((d) => {
            const label = dayLabels(d, today);
            return (
              <button
                key={d}
                type="button"
                className="datec"
                aria-pressed={d === date}
                aria-label={label.short}
                onClick={() => pick(() => setDate(d))}
              >
                <span className="w">{label.top}</span>
                <span className="d">{label.day}</span>
              </button>
            );
          })}
        </div>

        {court.durations.length > 1 && (
          <>
            <div className="lbl">How long?</div>
            <div className="durs" role="group" aria-label="Booking length">
              {court.durations.map((d, i) => (
                <button
                  key={`${d.minutes}-${d.sport ?? "any"}`}
                  type="button"
                  className="dur"
                  aria-pressed={i === durationIndex}
                  onClick={() => pick(() => setDurationIndex(i))}
                >
                  {d.label ? `${d.label} · ` : ""}
                  {lengthLabel(d.minutes)}
                  <span>
                    {d.pricePaise !== null
                      ? `${rupees(d.pricePaise)} fixed price`
                      : "Priced by the hour"}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="lbl">Pick a time</div>
        {failed && (
          <div className="note warn" role="alert">
            <Icon name="alert" />
            <span>
              Couldn’t load the slots. Check your connection.{" "}
              <button type="button" className="lnk" onClick={() => void load()}>
                Try again
              </button>
            </span>
          </div>
        )}
        {!data && !failed && <div className="skeleton" aria-label="Loading slots" />}
        {data && groups.length === 0 && (
          <div className="note">
            <Icon name="info" />
            <span>
              {date < today
                ? "No more slots tonight. Pick another date."
                : date === today
                  ? "No more slots today. Pick another date."
                  : "This court is closed on this day."}
            </span>
          </div>
        )}
        {groups.map((g) => {
          const free = g.slots.filter((s) => s.status === "FREE" && s.pricePaise !== null).length;
          return (
            <div key={g.name} className="sg">
              <div className="sgh">
                <span className={`ico ${g.icon}`}>
                  <Icon name={g.icon} size={16} />
                </span>
                <b>{g.name}</b>
                <span className={free ? "cnt" : "cnt full"}>{free ? `${free} free` : "Full"}</span>
              </div>
              <div className="sgrid">
                {g.slots.map((s) => {
                  const bookable = s.status === "FREE" && s.pricePaise !== null;
                  const on = bookable && s.startsAt === selected;
                  const sub = !bookable
                    ? s.status === "HELD"
                      ? "Being booked"
                      : s.status === "BLOCKED"
                        ? "Closed"
                        : s.status === "FREE"
                          ? "No price"
                          : "Booked"
                    : rupees(s.pricePaise!);
                  const cls = [
                    "sl",
                    on ? "on" : s.status === "HELD" ? "held" : !bookable ? "taken" : "",
                    flashing.has(s.startsAt) ? "flash" : "",
                  ].join(" ");
                  return (
                    <button
                      key={s.startsAt}
                      type="button"
                      className={cls}
                      disabled={!bookable}
                      aria-pressed={on}
                      aria-label={`${clock(s.start)}, ${sub}`}
                      onClick={() => {
                        setSelected(s.startsAt);
                        setJustTaken(null);
                      }}
                    >
                      <span className="t">{clock(s.start)}</span>
                      <span className="p">{sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {data && groups.length > 0 && (
          <div className="legendr" aria-hidden="true">
            <span>
              <i className="k-free" />
              Free
            </span>
            <span>
              <i className="k-held" />
              Being booked
            </span>
            <span>
              <i className="k-taken" />
              Booked
            </span>
            <span>
              <i className="k-on" />
              Your pick
            </span>
          </div>
        )}
      </div>

      <div className="cta">
        {justTaken ? (
          <div className="note warn" role="status">
            <Icon name="alert" />
            <span>
              <b>Just taken. Pick another time.</b>
              <br />
              Someone booked {justTaken} a moment ago.
            </span>
          </div>
        ) : chosen ? (
          <div className="sum">
            <span className="grow">
              <b>
                {court.name} · {dayLabels(date, today).short}
              </b>
              <br />
              <span className="muted">
                {clock(chosen.start)} – {clock(chosen.end)} · {lengthLabel(minutes)}
              </span>
            </span>
            <button type="button" className="lnk" onClick={() => setSelected(null)}>
              Clear
            </button>
          </div>
        ) : null}
        {/* TODO(TURF-402): sign in, hold the slot for 5 minutes and pay by UPI. */}
        <button type="button" className="ctab" disabled>
          <span className="l">
            {chosen ? rupees(chosen.pricePaise!) : "Pick a time to continue"}
            <small>
              {chosen ? "Online booking opens with UPI payments" : "Prices are on each slot"}
            </small>
          </span>
          <span className="r">
            {chosen ? "Coming soon" : ""}
            <Icon name="right" size={16} />
          </span>
        </button>
      </div>
    </section>
  );
}
