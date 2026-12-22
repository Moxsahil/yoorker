import type { VenuePage } from "@yoorker/contracts";
import { useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Share,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ApiError, messageOf } from "../api/client";
import { useHold, useVenuePage } from "../api/queries";
import { DAYS, EVENING, PITCHES, PLAYERS, rupees, type Slot } from "../data";
import {
  addDays,
  clock,
  courtLabel,
  dayOfMonth,
  localDate,
  monthName,
  paiseToRupees,
  shortDate,
  sportList,
  sportName,
  weekday,
  type Sport,
} from "../format";
import { Icon } from "../icons";
import { cheapest, lengthsFor, useTimes, venueSports, type TimeOption } from "../times";
import { face, radius, useTheme } from "../theme";
import {
  Avatar,
  Badge,
  Banner,
  BookingBar,
  Btn,
  Chip,
  Group,
  GroupLabel,
  HScroll,
  IconBtn,
  NavBar,
  Progress,
  Radio,
  Row,
  Screen,
  ScrollView,
  Seg,
  Txt,
  go,
} from "../ui";

export function SlotTile({
  slot,
  selected,
  onPress,
}: {
  slot: Slot;
  selected?: boolean;
  onPress?: () => void;
}) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const w = Math.floor((width - 40 - 16) / 3);
  const booked = slot.state === "booked";
  const fg = selected ? t.c.onBrand : t.c.ink;
  return (
    <Pressable
      disabled={booked}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: booked }}
      accessibilityLabel={`${slot.at}, ${booked ? "booked" : rupees(slot.price)}`}
      style={{
        width: w,
        height: 62,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        backgroundColor: selected ? t.c.brand : booked ? t.c.surface : t.c.card,
        borderWidth: selected || booked ? 0 : 1,
        borderColor: t.c.line,
      }}
    >
      <Txt v="label" num strike={booked} style={{ color: booked ? t.c.ink3 : fg }}>
        {slot.at}
      </Txt>
      {slot.state === "few" && !selected ? (
        <View style={{ paddingHorizontal: 6, borderRadius: 5, backgroundColor: t.c.volt }}>
          <Text style={{ fontFamily: face(600), fontSize: 12, lineHeight: 16, color: t.c.onVolt }}>
            1 left
          </Text>
        </View>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          {slot.state === "peak" && !selected && (
            <Icon name="lightning" size={12} fill color={t.c.warning} />
          )}
          <Text
            style={{
              fontFamily: face(500),
              fontSize: 12,
              lineHeight: 16,
              fontVariant: ["tabular-nums"],
              color: selected ? t.c.onBrand : slot.state === "peak" ? t.c.warning : t.c.ink2,
            }}
          >
            {booked ? "Booked" : rupees(slot.price)}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

function DayChip({
  day,
  date,
  hint,
  on,
  off,
  onPress,
}: {
  day: string;
  date: number;
  hint?: string;
  on: boolean;
  off?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const fg = on ? t.c.onBrand : off ? t.c.ink3 : t.c.ink;
  const sub = on ? t.c.onBrand : off ? t.c.ink3 : t.c.ink2;
  return (
    <Pressable
      onPress={() => !off && onPress()}
      accessibilityRole="button"
      accessibilityState={{ selected: on, disabled: off }}
      accessibilityLabel={hint ? `${day} ${date}, ${hint}` : `${day} ${date}`}
      style={{
        width: 54,
        height: 74,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: on ? t.c.brand : off ? t.c.surface : t.c.card,
        borderWidth: on || off ? 0 : 1,
        borderColor: t.c.line,
      }}
    >
      <Text style={{ fontFamily: face(500), fontSize: 12, lineHeight: 16, color: sub }}>{day}</Text>
      <Text
        style={{
          fontFamily: face(700),
          fontSize: 20,
          lineHeight: 24,
          color: fg,
          fontVariant: ["tabular-nums"],
        }}
      >
        {date}
      </Text>
      {hint ? (
        <Text style={{ fontFamily: face(600), fontSize: 11, lineHeight: 14, color: sub }}>
          {hint}
        </Text>
      ) : null}
    </Pressable>
  );
}

function CourtOption({
  name,
  detail,
  price,
  unit,
  on,
  disabled,
  onPress,
}: {
  name: string;
  detail: string;
  price: string;
  unit: string;
  on: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: on, disabled }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: radius.lg,
        backgroundColor: disabled ? t.c.surface : t.c.card,
        borderWidth: on ? 2 : 1,
        borderColor: on ? t.c.brand : t.c.line,
      }}
    >
      <Radio on={on} />
      <View style={{ flex: 1 }}>
        <Txt v="label" style={{ fontSize: 16, lineHeight: 22 }} c={disabled ? "ink2" : "ink"}>
          {name}
        </Txt>
        <Txt v="caption" c="ink2">
          {detail}
        </Txt>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Txt
          v="label"
          num
          c={disabled ? "ink2" : "ink"}
          style={{ fontSize: 16, lineHeight: 22, fontFamily: face(700) }}
        >
          {price}
        </Txt>
        <Txt v="caption" c="ink2" style={{ fontSize: 12, lineHeight: 16 }}>
          {unit}
        </Txt>
      </View>
    </Pressable>
  );
}

const newKey = () => `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

function tileFor(option: TimeOption): Slot {
  const price = cheapest(option);
  return {
    at: clock(option.start),
    price: price === null ? 0 : price / 100,
    state:
      option.free.length === 0
        ? "booked"
        : option.free.length === 1 && option.courts > 1
          ? "few"
          : "open",
  };
}

function SlotPicker({
  venue,
  initial,
}: {
  venue: VenuePage;
  initial: { date?: string; sport?: string; minutes?: string; start?: string };
}) {
  const insets = useSafeAreaInsets();
  const sports = venueSports(venue);
  const today = localDate(new Date(), venue.timezone);
  const days = Array.from({ length: 8 }, (_, i) => addDays(today, i));
  const [sport, setSport] = useState<Sport | undefined>(
    sports.find((s) => s === initial.sport) ?? sports[0],
  );
  const [date, setDate] = useState(days.find((d) => d === initial.date) ?? today);
  const lengths = lengthsFor(venue, sport);
  const [wanted, setWanted] = useState(Number(initial.minutes) || 60);
  const minutes = lengths.includes(wanted)
    ? wanted
    : (lengths.find((m) => m >= 60) ?? lengths[0] ?? 60);
  const { courts, times, loading, error, refetch } = useTimes(venue, date, minutes, sport);
  const [start, setStart] = useState<string | null>(initial.start ?? null);
  const [courtId, setCourtId] = useState<string | null>(null);
  const hold = useHold();
  const key = useRef({ for: "", value: "" });
  const chosen = times.find((o) => o.startsAt === start && o.free.length > 0) ?? null;
  const pick =
    chosen?.free.find((c) => c.courtId === courtId) ??
    chosen?.free.reduce<(typeof chosen.free)[number] | null>(
      (best, c) => (best === null || c.pricePaise < best.pricePaise ? c : best),
      null,
    ) ??
    null;
  const court = courts.find((c) => c.id === pick?.courtId);
  const open = times.filter((o) => o.free.length > 0).length;

  const book = () => {
    if (!chosen || !pick || hold.isPending) return;
    const selection = `${pick.courtId}|${chosen.startsAt}|${minutes}|${sport ?? ""}`;
    if (key.current.for !== selection) key.current = { for: selection, value: newKey() };
    hold.mutate(
      {
        courtId: pick.courtId,
        date,
        startsAt: chosen.startsAt,
        minutes,
        sport,
        idempotencyKey: key.current.value,
      },
      {
        onSuccess: (booking) => {
          key.current = { for: "", value: "" };
          go("checkout", { id: booking.id, slug: venue.slug, fresh: "1" });
        },
        onError: (e) => {
          if (e instanceof ApiError && e.status === 409) {
            setStart(null);
            refetch();
          }
          Alert.alert("Couldn't hold this slot", messageOf(e));
        },
      },
    );
  };

  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Pick a slot" sub={venue.name} />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        {sports.length > 1 && sport && (
          <View style={{ paddingHorizontal: 20, marginTop: 8 }}>
            <Seg
              items={sports.map((s) => [s, sportName(s)] as const)}
              value={sport}
              onChange={(s) => {
                setSport(s);
                setStart(null);
                setCourtId(null);
              }}
            />
          </View>
        )}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            paddingHorizontal: 20,
            marginTop: 20,
            marginBottom: 10,
          }}
        >
          <Txt v="label">{monthName(date)}</Txt>
          <Txt v="caption" c="ink2">
            Price for the whole slot
          </Txt>
        </View>
        <HScroll>
          {days.map((d) => (
            <DayChip
              key={d}
              day={weekday(d)}
              date={dayOfMonth(d)}
              hint={d === today ? "Today" : undefined}
              on={d === date}
              onPress={() => {
                setDate(d);
                setStart(null);
                setCourtId(null);
              }}
            />
          ))}
        </HScroll>
        {lengths.length > 1 && (
          <HScroll style={{ marginTop: 18 }}>
            {lengths.map((m) => (
              <Chip
                key={m}
                label={`${m} min`}
                selected={minutes === m}
                onPress={() => {
                  setWanted(m);
                  setStart(null);
                  setCourtId(null);
                }}
              />
            ))}
          </HScroll>
        )}
        <View style={{ paddingHorizontal: 20, marginTop: 22 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 10 }}>
            <Txt v="label">Times</Txt>
            {!loading && !error && (
              <Txt v="caption" c="ink2">
                {open} open
              </Txt>
            )}
          </View>
          {courts.length === 0 ? (
            <Txt c="ink2">No court here takes {minutes}-minute bookings for this sport.</Txt>
          ) : loading ? (
            <ActivityIndicator style={{ marginVertical: 24 }} />
          ) : error ? (
            <View style={{ gap: 10 }}>
              <Txt c="danger">{error}</Txt>
              <Btn
                label="Try again"
                icon="retry"
                kind="secondary"
                size="md"
                style={{ alignSelf: "flex-start" }}
                onPress={refetch}
              />
            </View>
          ) : times.length === 0 ? (
            <Txt c="ink2">No times left on {shortDate(date)}. Pick another day.</Txt>
          ) : (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {times.map((o) => (
                <SlotTile
                  key={o.startsAt}
                  slot={tileFor(o)}
                  selected={o.startsAt === chosen?.startsAt}
                  onPress={() => {
                    setStart(o.startsAt);
                    setCourtId(null);
                  }}
                />
              ))}
            </View>
          )}
        </View>
        {chosen && courts.length > 1 && (
          <View style={{ paddingHorizontal: 20, marginTop: 22, gap: 8 }}>
            <View
              style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 2 }}
            >
              <Txt v="label">Choose a court</Txt>
              <Txt v="caption" c="ink2">
                {chosen.free.length} free at {clock(chosen.start)}
              </Txt>
            </View>
            {courts.map((c) => {
              const free = chosen.free.find((f) => f.courtId === c.id);
              return (
                <CourtOption
                  key={c.id}
                  name={courtLabel(c.name)}
                  detail={`${sportList(c.sports)} · up to ${c.capacity} players`}
                  price={free ? paiseToRupees(free.pricePaise) : "Taken"}
                  unit={free ? `for ${minutes} min` : ""}
                  on={pick?.courtId === c.id}
                  disabled={!free}
                  onPress={() => setCourtId(c.id)}
                />
              );
            })}
          </View>
        )}
      </ScrollView>
      <BookingBar
        price={pick ? paiseToRupees(pick.pricePaise) : undefined}
        sub={
          chosen && court
            ? `${shortDate(date)} · ${clock(chosen.start)} · ${minutes} min · ${courtLabel(court.name)}`
            : undefined
        }
        cta={hold.isPending ? "Holding…" : chosen ? "Continue" : "Pick a time"}
        onPress={book}
      />
    </Screen>
  );
}

function LiveSlots({ slug }: { slug: string }) {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    date?: string;
    sport?: string;
    minutes?: string;
    start?: string;
  }>();
  const venue = useVenuePage(slug);
  if (!venue.data) {
    return (
      <Screen>
        <View style={{ paddingTop: insets.top }}>
          <NavBar title="Pick a slot" />
        </View>
        {venue.isError ? (
          <Txt c="danger" style={{ paddingHorizontal: 20, marginTop: 20 }}>
            {messageOf(venue.error)}
          </Txt>
        ) : (
          <ActivityIndicator style={{ marginTop: 48 }} />
        )}
      </Screen>
    );
  }
  return <SlotPicker venue={venue.data} initial={params} />;
}

export function Slots() {
  const { slug } = useLocalSearchParams<{ slug?: string }>();
  return slug ? <LiveSlots slug={slug} /> : <SampleSlots />;
}

function SampleSlots() {
  const insets = useSafeAreaInsets();
  const [sport, setSport] = useState<"football" | "cricket">("football");
  const [day, setDay] = useState(0);
  const [mins, setMins] = useState(60);
  const [slot, setSlot] = useState(1);
  const [pitch, setPitch] = useState("a");
  const chosen = EVENING[slot];
  const p = PITCHES.find((x) => x.id === pitch) ?? PITCHES[0];
  const hourly =
    p.price + (chosen.state === "peak" ? 400 : 0) - (chosen.at === "10:00 PM" ? 200 : 0);
  const price = Math.round((hourly * mins) / 60);
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar
          title="Pick a slot"
          sub="Kickback Turf"
          right={<IconBtn name="calendar" label="Month view" />}
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View style={{ paddingHorizontal: 20, marginTop: 8 }}>
          <Seg
            items={[
              ["football", "Football"],
              ["cricket", "Box cricket"],
            ]}
            value={sport}
            onChange={setSport}
          />
        </View>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            paddingHorizontal: 20,
            marginTop: 20,
            marginBottom: 10,
          }}
        >
          <Txt v="label">December</Txt>
          <Txt v="caption" c="ink2">
            Prices per hour
          </Txt>
        </View>
        <HScroll>
          {DAYS.map((d, i) => (
            <DayChip
              key={i}
              day={d.day}
              date={d.date}
              hint={d.hint}
              on={i === day}
              off={d.off}
              onPress={() => setDay(i)}
            />
          ))}
        </HScroll>
        <HScroll style={{ marginTop: 18 }}>
          {[60, 90, 120].map((m) => (
            <Chip key={m} label={`${m} min`} selected={mins === m} onPress={() => setMins(m)} />
          ))}
        </HScroll>
        <View style={{ paddingHorizontal: 20, marginTop: 22 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 10 }}>
            <Txt v="label">Evening</Txt>
            <Txt v="caption" c="ink2">
              {EVENING.filter((s) => s.state !== "booked").length} open
            </Txt>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {EVENING.map((s, i) => (
              <SlotTile key={s.at} slot={s} selected={i === slot} onPress={() => setSlot(i)} />
            ))}
          </View>
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 22, gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 2 }}>
            <Txt v="label">Choose a pitch</Txt>
            <Txt v="caption" c="ink2">
              2 free at {chosen.at.replace(":00", "")}
            </Txt>
          </View>
          {PITCHES.map((x) => (
            <CourtOption
              key={x.id}
              name={x.name}
              detail={x.detail}
              price={rupees(x.price)}
              unit="per hour"
              on={x.id === pitch}
              onPress={() => setPitch(x.id)}
            />
          ))}
        </View>
      </ScrollView>
      <BookingBar
        price={rupees(price)}
        sub={`${DAYS[day].day} ${DAYS[day].date} Dec · ${chosen.at} · ${mins} min · ${p.name}`}
        cta="Continue"
        onPress={() => go("checkout")}
      />
    </Screen>
  );
}

export function Split() {
  const insets = useSafeAreaInsets();
  const [reminded, setReminded] = useState<string[]>([]);
  const paid = PLAYERS.filter((p) => p.paid).length;
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Split payment" sub="Kickback Turf · Tonight, 6 PM" />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View style={{ paddingHorizontal: 20, marginTop: 18 }}>
          <Txt v="caption" c="ink2">
            Collected
          </Txt>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
            <Txt v="display" num>
              {rupees(paid * 280)}
            </Txt>
            <Txt c="ink2" num>
              of ₹1,400
            </Txt>
          </View>
          <View style={{ marginTop: 12 }}>
            <Progress value={paid / PLAYERS.length} height={8} />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
            <Txt v="caption" c="ink2">
              {paid} of {PLAYERS.length} paid
            </Txt>
            <Txt v="caption" c="ink2" num>
              ₹280 each
            </Txt>
          </View>
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
          <Banner text="When a friend pays, their ₹280 is refunded to your UPI. Nothing to chase." />
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
          <GroupLabel>Players</GroupLabel>
          <Group>
            {PLAYERS.map((p, i) => (
              <Row
                key={p.initials}
                first={i === 0}
                lead={<Avatar initials={p.initials} tone={p.tone} />}
                title={p.name}
                sub={reminded.includes(p.initials) ? "₹280 due · reminded just now" : p.note}
                right={
                  p.paid ? (
                    <Badge tone="success" label="Paid" icon="check" />
                  ) : (
                    <Btn
                      label={reminded.includes(p.initials) ? "Sent" : "Remind"}
                      kind="secondary"
                      size="sm"
                      disabled={reminded.includes(p.initials)}
                      onPress={() => setReminded((r) => [...r, p.initials])}
                    />
                  )
                }
              />
            ))}
          </Group>
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta="Send payment link"
        icon="whatsapp"
        onPress={() =>
          Share.share({ message: "Pay your ₹280 for football tonight: https://yoorker.com/s/7K2M" })
        }
      />
    </Screen>
  );
}
