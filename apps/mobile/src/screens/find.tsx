import * as Clipboard from "expo-clipboard";
import { Image } from "expo-image";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { VenueId } from "@/data";

import { HERE, PLACES, SPORTS, rupees, sportImg } from "../data";
import { Icon, type IconName } from "../icons";
import { EmptyArt, Sheet } from "../kit";
import { Marked, SearchField } from "../search";
import { face, radius, useTheme } from "../theme";
import { Btn, Chip, NavBar, Screen, ScrollView, Txt, back, go } from "../ui";
import { VenueCard, placeSummary } from "./discover";

const COUNT: Record<string, number> = {
  football: 14,
  cricket: 9,
  badminton: 11,
  padel: 4,
  pickleball: 6,
  tennis: 5,
  basketball: 3,
  tabletennis: 7,
};

const AREAS: [string, number][] = [
  ["Sector 29", 6],
  ["Sector 52", 4],
  ["Sector 44", 3],
  ["Golf Course Road", 5],
  ["Sushant Lok 1", 2],
  ["DLF Phase 4", 3],
];

const POPULAR = ["Football tonight", "Padel under ₹1,500", "Floodlit turfs", "Box cricket Sunday"];

type Recent = { key: string; title: string; sub: string; venue?: VenueId; q?: string };

const RECENT: Recent[] = [
  { key: "kbt", title: "Kickback Turf", sub: "Football · Sector 52", venue: "kbt" },
  { key: "padel", title: "Padel near Golf Course Road", sub: "Search", q: "Padel" },
  { key: "s29", title: "Sector 29", sub: "Area · 6 venues", q: "Sector 29" },
];

function Tile({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={{
        width: 44,
        height: 44,
        borderRadius: radius.md,
        backgroundColor: t.c.surface,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {children}
    </View>
  );
}

function Head({
  title,
  action,
}: {
  title: string;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "baseline",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        marginTop: 22,
        marginBottom: 6,
      }}
    >
      <Txt v="caption" c="ink2" style={{ fontFamily: face(600) }}>
        {title}
      </Txt>
      {action && (
        <Pressable onPress={action.onPress} hitSlop={8}>
          <Txt v="caption" c="brand" style={{ fontFamily: face(600) }}>
            {action.label}
          </Txt>
        </Pressable>
      )}
    </View>
  );
}

function Hit({
  tile,
  title,
  sub,
  onPress,
  end,
}: {
  tile: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  onPress: () => void;
  end?: ReactNode;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingHorizontal: 20,
        paddingVertical: 8,
        backgroundColor: pressed ? t.c.fill : "transparent",
      })}
    >
      <Tile>{tile}</Tile>
      <View style={{ flex: 1, gap: 1 }}>
        {title}
        {sub}
      </View>
      {end}
    </Pressable>
  );
}

export function Search() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [q, setQ] = useState("");
  const [recent, setRecent] = useState(RECENT);
  const k = q.trim();
  const low = k.toLowerCase();
  const sports = low ? SPORTS.filter((s) => s.name.toLowerCase().includes(low)) : [];
  const areas = low ? AREAS.filter(([a]) => a.toLowerCase().includes(low)) : [];
  const venues = low
    ? PLACES.filter(
        (p) =>
          p.name.toLowerCase().includes(low) ||
          p.area.toLowerCase().includes(low) ||
          p.sports.toLowerCase().includes(low),
      )
    : [];
  const none = !!low && !sports.length && !areas.length && !venues.length;
  const w = (width - 40 - 10) / 2;
  return (
    <Screen>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 6 }}>
        <SearchField value={q} onChange={setQ} onSubmit={() => k && go("explore")} />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      >
        {!low ? (
          <>
            {recent.length > 0 && (
              <>
                <Head title="Recent" action={{ label: "Clear", onPress: () => setRecent([]) }} />
                {recent.map((r) => {
                  const place = r.venue ? PLACES.find((p) => p.id === r.venue) : undefined;
                  return (
                    <Hit
                      key={r.key}
                      tile={
                        place ? (
                          <Image
                            source={place.photo}
                            style={{ width: 44, height: 44 }}
                            contentFit="cover"
                          />
                        ) : (
                          <Icon
                            name={r.sub === "Search" ? "recent" : "pin"}
                            size={20}
                            color={t.c.ink2}
                          />
                        )
                      }
                      title={<Txt v="label">{r.title}</Txt>}
                      sub={
                        <Txt v="caption" c="ink2">
                          {r.sub}
                        </Txt>
                      }
                      onPress={() => (r.venue ? go("venue", { id: r.venue }) : setQ(r.q ?? ""))}
                      end={
                        <Pressable
                          accessibilityLabel={`Remove ${r.title}`}
                          hitSlop={10}
                          onPress={() => setRecent((cur) => cur.filter((x) => x.key !== r.key))}
                        >
                          <Icon name="x" size={16} color={t.c.ink3} />
                        </Pressable>
                      }
                    />
                  );
                })}
              </>
            )}
            <Head title="Popular near Sector 29" />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 20 }}>
              {POPULAR.map((c) => (
                <Chip key={c} label={c} onPress={() => go("explore")} />
              ))}
            </View>
            <Head title="Browse by sport" />
            <View
              style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: 20 }}
            >
              {SPORTS.map((s) => (
                <Pressable
                  key={s.id}
                  onPress={() => setQ(s.name)}
                  style={{
                    width: w,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    padding: 10,
                    borderRadius: radius.md,
                    backgroundColor: t.c.surface,
                  }}
                >
                  <Image
                    source={sportImg(s.id)}
                    style={{ width: 36, height: 36 }}
                    contentFit="contain"
                  />
                  <View style={{ flex: 1 }}>
                    <Txt v="label" lines={1}>
                      {s.name}
                    </Txt>
                    <Txt v="caption" c="ink2">
                      {COUNT[s.id]} venues
                    </Txt>
                  </View>
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={() => go("area")}
              style={{
                marginHorizontal: 20,
                marginTop: 20,
                padding: 16,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: t.c.line,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
              }}
            >
              <Icon name="map-line" size={22} color={t.c.ink} />
              <View style={{ flex: 1 }}>
                <Txt v="label">Playing somewhere else?</Txt>
                <Txt v="caption" c="ink2">
                  Change the area you search in
                </Txt>
              </View>
              <Icon name="caret-right" size={18} color={t.c.ink2} />
            </Pressable>
          </>
        ) : none ? (
          <View style={{ alignItems: "center", paddingTop: 48, paddingHorizontal: 32, gap: 8 }}>
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: radius.full,
                backgroundColor: t.c.surface,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 6,
              }}
            >
              <Icon name="search" size={28} color={t.c.ink2} />
            </View>
            <Txt v="title3" center>
              No turfs match “{k}”
            </Txt>
            <Txt c="ink2" center>
              Check the spelling, or try a sport or an area.
            </Txt>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 8,
                marginTop: 10,
              }}
            >
              {["Football", "Box cricket", "Sector 29"].map((c) => (
                <Chip key={c} label={c} onPress={() => setQ(c)} />
              ))}
            </View>
          </View>
        ) : (
          <>
            {sports.length > 0 && <Head title="Sports" />}
            {sports.map((s) => (
              <Hit
                key={s.id}
                tile={
                  <Image
                    source={sportImg(s.id)}
                    style={{ width: 32, height: 32 }}
                    contentFit="contain"
                  />
                }
                title={<Marked text={s.name} q={k} />}
                sub={
                  <Txt v="caption" c="ink2">
                    {COUNT[s.id]} venues near you
                  </Txt>
                }
                onPress={() => go("explore")}
              />
            ))}
            {areas.length > 0 && <Head title="Areas" />}
            {areas.map(([a, n]) => (
              <Hit
                key={a}
                tile={<Icon name="pin" size={20} color={t.c.ink2} />}
                title={<Marked text={a} q={k} />}
                sub={
                  <Txt v="caption" c="ink2">
                    {n} venues · {HERE.city}
                  </Txt>
                }
                onPress={() => go("explore")}
              />
            ))}
            {venues.length > 0 && <Head title="Venues" />}
            {venues.map((p) => (
              <Hit
                key={p.id}
                tile={
                  <Image source={p.photo} style={{ width: 44, height: 44 }} contentFit="cover" />
                }
                title={<Marked text={p.name} q={k} />}
                sub={<Marked sub text={`${p.sports} · ${p.area} · ${rupees(p.from)}/hr`} q={k} />}
                onPress={() => go("venue", { id: p.id })}
              />
            ))}
            <View
              style={{ height: 1, backgroundColor: t.c.line, marginHorizontal: 20, marginTop: 12 }}
            />
            <Hit
              tile={<Icon name="search" size={20} color={t.c.brand} />}
              title={
                <Txt v="label" c="brand">
                  See all results for “{k}”
                </Txt>
              }
              onPress={() => go("explore")}
              end={<Icon name="arrow-right" size={18} color={t.c.brand} />}
            />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const WHEN = ["Now", "Tonight", "Tomorrow", "This weekend"];
const PRICE = ["Under ₹1,000", "₹1,000 – 1,500", "₹1,500+"];
const DIST = ["2 km", "5 km", "10 km", "Any"];
const FACILITIES: [string, IconName][] = [
  ["Floodlit", "lightbulb"],
  ["Parking", "car"],
  ["Showers", "shower"],
  ["Drinking water", "drop"],
  ["First aid", "first-aid"],
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={{
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderTopWidth: 1,
        borderTopColor: t.c.line,
      }}
    >
      <Txt v="label" style={{ marginBottom: 10 }}>
        {title}
      </Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{children}</View>
    </View>
  );
}

export function Filters() {
  const [when, setWhen] = useState("Tonight");
  const [price, setPrice] = useState<string | null>("₹1,000 – 1,500");
  const [dist, setDist] = useState("5 km");
  const [fac, setFac] = useState<string[]>(["Floodlit"]);
  const count = Math.max(
    2,
    18 - fac.length * 3 - (price ? 3 : 0) - (dist === "2 km" ? 6 : dist === "5 km" ? 2 : 0),
  );
  const clear = () => {
    setWhen("Now");
    setPrice(null);
    setDist("Any");
    setFac([]);
  };
  return (
    <Sheet
      title="Filters"
      footer={
        <View
          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
        >
          <Btn label="Clear all" kind="ghost" onPress={clear} />
          <Btn label={`Show ${count} turfs`} onPress={back} />
        </View>
      }
    >
      <View style={{ paddingHorizontal: 20, paddingVertical: 12 }}>
        <Txt v="label" style={{ marginBottom: 10 }}>
          When
        </Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {WHEN.map((x) => (
            <Chip key={x} label={x} selected={when === x} onPress={() => setWhen(x)} />
          ))}
        </View>
      </View>
      <Section title="Price per hour">
        {PRICE.map((x) => (
          <Chip
            key={x}
            label={x}
            selected={price === x}
            onPress={() => setPrice(price === x ? null : x)}
          />
        ))}
      </Section>
      <Section title="Distance">
        {DIST.map((x) => (
          <Chip key={x} label={x} selected={dist === x} onPress={() => setDist(x)} />
        ))}
      </Section>
      <Section title="Facilities">
        {FACILITIES.map(([x, icon]) => (
          <Chip
            key={x}
            label={x}
            icon={icon}
            selected={fac.includes(x)}
            onPress={() => setFac((f) => (f.includes(x) ? f.filter((y) => y !== x) : [...f, x]))}
          />
        ))}
      </Section>
    </Sheet>
  );
}

export function Saved() {
  const insets = useSafeAreaInsets();
  const [ids, setIds] = useState<string[]>(["kbt", "glp", "smh"]);
  const list = PLACES.filter((p) => ids.includes(p.id));
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Saved venues" />
      </View>
      {list.length ? (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: 60,
            gap: 24,
          }}
        >
          {list.map((p) => (
            <View key={p.id}>
              <VenueCard venue={placeSummary(p)} saved />
              <Btn
                label="Remove from saved"
                kind="ghost"
                size="sm"
                style={{ marginTop: 4, paddingHorizontal: 0 }}
                onPress={() => setIds((x) => x.filter((y) => y !== p.id))}
              />
            </View>
          ))}
        </ScrollView>
      ) : (
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 32,
            gap: 8,
            paddingBottom: 80,
          }}
        >
          <EmptyArt />
          <Txt v="title3" style={{ fontFamily: face(700), marginTop: 12 }}>
            No saved venues
          </Txt>
          <Txt c="ink2" center>
            Tap the heart on a venue to keep it here.
          </Txt>
          <Btn
            label="Find a turf"
            style={{ marginTop: 12, alignSelf: "center" }}
            onPress={() => go("explore")}
          />
        </View>
      )}
    </Screen>
  );
}

const OFFERS = [
  {
    code: "PLAY100",
    title: "₹100 off your first booking",
    sub: "Bookings over ₹800 · ends 31 Dec",
    tone: "brand",
  },
  {
    code: "WEEKDAY20",
    title: "20% off weekday mornings",
    sub: "Before 12 PM, Mon – Fri · up to ₹200",
    tone: "volt",
  },
  {
    code: "SQUAD50",
    title: "₹50 off when 4 or more split",
    sub: "Any venue · split before you pay",
    tone: "info",
  },
];

export function Offers() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <Screen bg="surface">
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Offers" />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 60, gap: 12 }}
      >
        <Txt c="ink2" style={{ marginBottom: 4 }}>
          Apply a code on Review and pay, before you pay. One code a booking.
        </Txt>
        {OFFERS.map((o) => {
          const [bg, fg] =
            o.tone === "volt"
              ? [t.c.volt, t.c.onVolt]
              : o.tone === "info"
                ? [t.c.infoSoft, t.c.info]
                : [t.c.brandSoft, t.c.brand];
          return (
            <View
              key={o.code}
              style={{
                flexDirection: "row",
                borderRadius: radius.lg,
                backgroundColor: t.c.card,
                borderWidth: 1,
                borderColor: t.c.line,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  width: 72,
                  backgroundColor: bg,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="percent" size={28} color={fg} weight="bold" />
              </View>
              <View style={{ flex: 1, padding: 14, gap: 2 }}>
                <Txt v="label" style={{ fontSize: 16, lineHeight: 22 }}>
                  {o.title}
                </Txt>
                <Txt v="caption" c="ink2">
                  {o.sub}
                </Txt>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginTop: 10,
                  }}
                >
                  <View
                    style={{
                      borderWidth: 1.5,
                      borderStyle: "dashed",
                      borderColor: t.c.lineStrong,
                      borderRadius: radius.sm,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: face(700),
                        fontSize: 14,
                        letterSpacing: 1,
                        color: t.c.ink,
                      }}
                    >
                      {o.code}
                    </Text>
                  </View>
                  <Btn
                    label={copied === o.code ? "Copied" : "Copy"}
                    icon={copied === o.code ? "check" : "copy"}
                    kind="tonal"
                    size="sm"
                    onPress={() => {
                      Clipboard.setStringAsync(o.code).catch(() => undefined);
                      setCopied(o.code);
                    }}
                  />
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

type Alert = {
  id: string;
  icon: IconName;
  tone: "brand" | "info" | "warning" | "volt";
  title: string;
  body: string;
  when: string;
  day: "Today" | "Earlier";
};

const ALERTS: Alert[] = [
  {
    id: "a1",
    icon: "clock",
    tone: "warning",
    title: "Your game is in 2 hours",
    body: "Kickback Turf, Pitch A at 6 PM. Gate code 7K2M.",
    when: "4:00 PM",
    day: "Today",
  },
  {
    id: "a2",
    icon: "wallet",
    tone: "info",
    title: "Aditi paid her share",
    body: "₹280 is on its way back to you.",
    when: "3:02 PM",
    day: "Today",
  },
  {
    id: "a3",
    icon: "wallet",
    tone: "info",
    title: "Rohan paid his share",
    body: "₹280 is on its way back to you.",
    when: "2:14 PM",
    day: "Today",
  },
  {
    id: "a4",
    icon: "ticket",
    tone: "brand",
    title: "You're booked",
    body: "Tonight, 6 – 7 PM at Kickback Turf.",
    when: "11:20 AM",
    day: "Today",
  },
  {
    id: "a5",
    icon: "refund",
    tone: "brand",
    title: "Refund sent",
    body: "₹1,420 for Backfoot Arena is back with your bank.",
    when: "Mon",
    day: "Earlier",
  },
  {
    id: "a6",
    icon: "percent",
    tone: "volt",
    title: "Weekday mornings, 20% off",
    body: "Use WEEKDAY20 before 12 PM, Monday to Friday.",
    when: "Sun",
    day: "Earlier",
  },
];

export function Alerts() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [read, setRead] = useState<string[]>(["a5", "a6"]);
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar
          title="Notifications"
          right={
            <Btn
              label="Mark all read"
              kind="ghost"
              size="sm"
              onPress={() => setRead(ALERTS.map((a) => a.id))}
            />
          }
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
        {(["Today", "Earlier"] as const).map((day) => (
          <View key={day} style={{ marginTop: 8 }}>
            <Txt
              v="caption"
              c="ink2"
              style={{ fontFamily: face(600), paddingHorizontal: 20, paddingVertical: 8 }}
            >
              {day}
            </Txt>
            {ALERTS.filter((a) => a.day === day).map((a) => {
              const unread = !read.includes(a.id);
              const [bg, fg] =
                a.tone === "warning"
                  ? [t.c.warningSoft, t.c.warning]
                  : a.tone === "info"
                    ? [t.c.infoSoft, t.c.info]
                    : a.tone === "volt"
                      ? [t.c.volt, t.c.onVolt]
                      : [t.c.brandSoft, t.c.brand];
              return (
                <Pressable
                  key={a.id}
                  onPress={() => setRead((r) => [...r, a.id])}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    gap: 14,
                    paddingHorizontal: 20,
                    paddingVertical: 12,
                    backgroundColor: pressed ? t.c.fill : "transparent",
                  })}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: bg,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon
                      name={a.icon}
                      size={20}
                      color={fg}
                      weight={a.icon === "percent" ? "bold" : "regular"}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                      <Txt v="label" style={{ flex: 1, fontFamily: face(unread ? 700 : 500) }}>
                        {a.title}
                      </Txt>
                      <Txt v="caption" c="ink2">
                        {a.when}
                      </Txt>
                    </View>
                    <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
                      {a.body}
                    </Txt>
                  </View>
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      marginTop: 6,
                      backgroundColor: unread ? t.c.brand : "transparent",
                    }}
                  />
                </Pressable>
              );
            })}
          </View>
        ))}
        <Txt v="caption" c="ink2" center style={{ marginTop: 16 }}>
          That&apos;s everything from the last 30 days.
        </Txt>
      </ScrollView>
    </Screen>
  );
}
