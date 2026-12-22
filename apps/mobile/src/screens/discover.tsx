import type { DiscoverVenue, MyBooking } from "@yoorker/contracts";
import { Image, type ImageStyle } from "expo-image";
import { useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { VenueId } from "@/data";

import { messageOf } from "../api/client";
import { useMyBookings, useNearby } from "../api/queries";
import { useSession } from "../api/session";
import { PLACES, rupees, sportImg, type Place } from "../data";
import {
  SPORT_OPTIONS,
  clock,
  courtLabel,
  dayOfMonth,
  deviceToday,
  distance,
  monthShort,
  paiseToRupees,
  relativeDay,
  sportId,
  sportList,
  sportName,
  untilStart,
  type Sport,
} from "../format";
import { Icon, type IconName } from "../icons";
import { StateIcon } from "../kit";
import { useHere } from "../location";
import { useNow } from "../now";
import { SearchBar } from "../search";
import { face, radius, type, useTheme } from "../theme";
import {
  Btn,
  Chip,
  Group,
  HScroll,
  IconBtn,
  MapImage,
  MeDot,
  PhotoBadge,
  PricePin,
  Screen,
  ScrollView,
  TabDock,
  Txt,
  go,
  useTabScroll,
} from "../ui";

export type VenueSummary = {
  key: string;
  name: string;
  line: string;
  area: string;
  from: string | null;
  photo: number | string | null;
  art: number | null;
  badge?: string;
  open: () => void;
};

export const placeSummary = (p: Place): VenueSummary => ({
  key: p.id,
  name: p.name,
  line: `${p.sports} · ${p.area} · ${p.km}`,
  area: `${p.area} · ${p.km}`,
  from: rupees(p.from),
  photo: p.photo,
  art: null,
  badge: p.badge,
  open: () => go("venue", { id: p.id }),
});

const nearbySummary = (v: DiscoverVenue): VenueSummary => {
  const where = [v.locality ?? v.city.name, distance(v.distanceMeters)].join(" · ");
  const first = v.sports[0];
  return {
    key: v.id,
    name: v.name,
    line: `${sportList(v.sports)} · ${where}`,
    area: where,
    from: v.fromPricePerHourPaise === null ? null : paiseToRupees(v.fromPricePerHourPaise),
    photo: v.photo,
    art: first ? sportImg(sportId(first)) : null,
    open: () => go("venue", { slug: v.slug, m: String(v.distanceMeters) }),
  };
};

export function VenuePhoto({
  photo,
  art,
  style,
}: {
  photo: number | string | null;
  art: number | null;
  style: StyleProp<ImageStyle>;
}) {
  const t = useTheme();
  if (photo !== null) {
    return (
      <Image
        source={typeof photo === "string" ? { uri: photo } : photo}
        style={style}
        contentFit="cover"
      />
    );
  }
  return (
    <View
      style={[style, { backgroundColor: t.c.fill, alignItems: "center", justifyContent: "center" }]}
    >
      {art !== null && (
        <Image source={art} style={{ width: "45%", height: "45%" }} contentFit="contain" />
      )}
    </View>
  );
}

function NextGame({ booking }: { booking: MyBooking }) {
  const t = useTheme();
  const now = useNow();
  return (
    <Pressable
      onPress={() => go("booking", { id: booking.id, slug: booking.venue.slug })}
      style={{
        borderRadius: radius.lg,
        backgroundColor: t.c.pitch,
        padding: 16,
        gap: 14,
        overflow: "hidden",
      }}
    >
      <View
        style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, flexDirection: "row" }}
      >
        {Array.from({ length: 12 }, (_, i) => (
          <View
            key={i}
            style={{ width: 32, backgroundColor: i % 2 ? "rgba(0, 0, 0, 0.07)" : "transparent" }}
          />
        ))}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View
          style={{
            width: 52,
            height: 56,
            borderRadius: radius.md,
            backgroundColor: "#ffffff",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontFamily: face(700), fontSize: 11, lineHeight: 14, color: "#c8322b" }}>
            {monthShort(booking.date).toUpperCase()}
          </Text>
          <Text style={{ fontFamily: face(700), fontSize: 22, lineHeight: 24, color: "#121412" }}>
            {dayOfMonth(booking.date)}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: face(700), fontSize: 17, lineHeight: 22, color: t.c.onPitch }}>
            {booking.venue.name}
          </Text>
          <Text style={[type.caption, { color: t.c.onPitch }]}>
            {relativeDay(booking.date, deviceToday())} · {clock(booking.start)} ·{" "}
            {courtLabel(booking.courtName)}
          </Text>
        </View>
      </View>
      <View
        style={{
          alignSelf: "flex-start",
          height: 26,
          paddingHorizontal: 10,
          borderRadius: radius.full,
          backgroundColor: t.c.volt,
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
        }}
      >
        <Icon name="timer" size={14} color={t.c.onVolt} />
        <Text
          style={{
            fontFamily: face(700),
            fontSize: 12,
            color: t.c.onVolt,
            fontVariant: ["tabular-nums"],
          }}
        >
          {untilStart(Date.parse(booking.startsAt) - now)}
        </Text>
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: "rgba(255, 255, 255, 0.18)",
        }}
      >
        <Text style={{ fontFamily: face(600), fontSize: 13, color: t.c.onPitch }}>
          {booking.reference}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Text style={{ fontFamily: face(600), fontSize: 13, color: t.c.onPitch }}>Ticket</Text>
          <Icon name="arrow-right" size={16} color={t.c.onPitch} />
        </View>
      </View>
    </Pressable>
  );
}

export function VenueCard({
  venue,
  width,
  saved: initial = false,
}: {
  venue: VenueSummary;
  width?: number;
  saved?: boolean;
}) {
  const t = useTheme();
  const [saved, setSaved] = useState(initial);
  return (
    <Pressable onPress={venue.open} style={{ width, gap: 10 }}>
      <View
        style={{
          aspectRatio: 4 / 3,
          borderRadius: radius.lg,
          overflow: "hidden",
          backgroundColor: t.c.fill,
        }}
      >
        <VenuePhoto photo={venue.photo} art={venue.art} style={{ flex: 1 }} />
        {venue.badge && (
          <View style={{ position: "absolute", top: 12, left: 12 }}>
            <PhotoBadge label={venue.badge} />
          </View>
        )}
        <View style={{ position: "absolute", top: 10, right: 10 }}>
          <IconBtn
            name="heart"
            label={saved ? `Remove ${venue.name} from saved` : `Save ${venue.name}`}
            kind="glass"
            small
            fill={saved}
            color={saved ? t.c.danger : undefined}
            onPress={() => setSaved((s) => !s)}
          />
        </View>
      </View>
      <View style={{ gap: 1 }}>
        <Txt v="label" style={{ fontSize: 16, lineHeight: 22 }}>
          {venue.name}
        </Txt>
        <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }} lines={1}>
          {venue.line}
        </Txt>
        {venue.from && (
          <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
            From{" "}
            <Text style={{ fontFamily: face(700), color: t.c.ink, fontVariant: ["tabular-nums"] }}>
              {venue.from}
            </Text>{" "}
            /hr
          </Txt>
        )}
      </View>
    </Pressable>
  );
}

export function CompactVenue({ venue }: { venue: VenueSummary }) {
  return (
    <Pressable onPress={venue.open} style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
      <VenuePhoto
        photo={venue.photo}
        art={venue.art}
        style={{ width: 88, height: 88, borderRadius: radius.md }}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt v="label" style={{ fontSize: 16, lineHeight: 22 }}>
          {venue.name}
        </Txt>
        <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
          {venue.area}
        </Txt>
        {venue.from && (
          <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
            From{" "}
            <Txt v="callout" style={{ fontFamily: face(700) }} num>
              {venue.from}
            </Txt>{" "}
            /hr
          </Txt>
        )}
      </View>
    </Pressable>
  );
}

function Notice({
  icon,
  tone,
  title,
  text,
  action,
}: {
  icon: IconName;
  tone: "info" | "neutral" | "warning";
  title: string;
  text: string;
  action?: { label: string; icon?: IconName; onPress: () => void };
}) {
  return (
    <Group style={{ padding: 20, gap: 10 }}>
      <StateIcon icon={icon} tone={tone} size={56} />
      <Txt v="title3" style={{ fontFamily: face(700) }}>
        {title}
      </Txt>
      <Txt c="ink2">{text}</Txt>
      {action && (
        <Btn
          label={action.label}
          icon={action.icon}
          size="md"
          style={{ alignSelf: "flex-start", marginTop: 6 }}
          onPress={action.onPress}
        />
      )}
    </Group>
  );
}

function NearbyList({ sport }: { sport: Sport | undefined }) {
  const here = useHere();
  const nearby = useNearby(here.here, sport);
  if (here.status === "off" || here.status === "blocked") {
    return (
      <View style={{ paddingHorizontal: 20, marginTop: 32 }}>
        <Notice
          icon="map-line"
          tone="info"
          title="Location is off"
          text="Turn it on to see the turfs and courts closest to you, nearest first."
          action={{
            label: here.status === "blocked" ? "Open Settings" : "Turn on",
            icon: "locate",
            onPress: () => void here.ask(),
          }}
        />
      </View>
    );
  }
  if (!here.here || nearby.isPending) {
    return <ActivityIndicator style={{ marginTop: 48 }} />;
  }
  if (nearby.isError) {
    return (
      <View style={{ paddingHorizontal: 20, marginTop: 32 }}>
        <Notice
          icon="cloud-warning"
          tone="warning"
          title="Couldn't load venues"
          text={messageOf(nearby.error)}
          action={{ label: "Try again", icon: "retry", onPress: () => void nearby.refetch() }}
        />
      </View>
    );
  }
  const { area, venues } = nearby.data;
  if (venues.length === 0) {
    return (
      <View style={{ paddingHorizontal: 20, marginTop: 32 }}>
        <Notice
          icon="compass"
          tone="neutral"
          title={
            sport ? `No ${sportName(sport).toLowerCase()} near you yet` : "No turfs near you yet"
          }
          text={`Nothing on Yoorker within ${area.radiusKm} km of you yet. We're adding venues city by city.`}
        />
      </View>
    );
  }
  const cards = venues.map(nearbySummary);
  return (
    <>
      <View
        style={{
          flexDirection: "row",
          alignItems: "baseline",
          justifyContent: "space-between",
          paddingHorizontal: 20,
          marginTop: 32,
          marginBottom: 12,
        }}
      >
        <Txt v="title2">Near you</Txt>
        {area.expanded && (
          <Txt v="caption" c="ink2">
            Within {area.radiusKm} km
          </Txt>
        )}
      </View>
      <HScroll gap={12}>
        {cards.slice(0, 3).map((v) => (
          <VenueCard key={v.key} venue={v} width={272} />
        ))}
      </HScroll>
      {cards.length > 3 && (
        <>
          <Txt v="title2" style={{ paddingHorizontal: 20, marginTop: 32, marginBottom: 14 }}>
            More nearby
          </Txt>
          <View style={{ paddingHorizontal: 20, gap: 16 }}>
            {cards.slice(3).map((v) => (
              <CompactVenue key={v.key} venue={v} />
            ))}
          </View>
        </>
      )}
    </>
  );
}

export function Home() {
  const t = useTheme();
  const scroll = useTabScroll(6);
  const session = useSession();
  const here = useHere();
  const [sport, setSport] = useState<Sport | "all">("all");
  const upcoming = useMyBookings("upcoming", session.status === "in");
  const next = upcoming.data?.pages[0]?.items.find((b) => b.status === "CONFIRMED");
  const place = here.status === "on" ? (here.here?.place ?? "Your location") : "Turn on location";
  return (
    <Screen>
      <ScrollView {...scroll}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 20,
            paddingBottom: 14,
          }}
        >
          <View style={{ flex: 1 }}>
            <Txt v="caption" c="ink2">
              Playing near
            </Txt>
            <Pressable
              onPress={here.status === "on" ? undefined : () => void here.ask()}
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Text
                numberOfLines={1}
                style={[type.title3, { fontFamily: face(700), color: t.c.ink, flexShrink: 1 }]}
              >
                {place}
              </Text>
              <Icon name="caret-down" size={16} color={t.c.ink} />
            </Pressable>
          </View>
          <IconBtn
            name="bell"
            label="Notifications"
            dot={t.c.danger}
            onPress={() => go("alerts")}
          />
        </View>
        <View style={{ paddingHorizontal: 20 }}>
          <SearchBar />
        </View>
        <HScroll style={{ marginTop: 16 }}>
          <Chip label="All" selected={sport === "all"} onPress={() => setSport("all")} />
          {SPORT_OPTIONS.map((s) => (
            <Chip
              key={s}
              label={sportName(s)}
              img={sportImg(sportId(s))}
              selected={sport === s}
              onPress={() => setSport(s)}
            />
          ))}
        </HScroll>
        {next && (
          <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
            <NextGame booking={next} />
          </View>
        )}
        <NearbyList sport={sport === "all" ? undefined : sport} />
      </ScrollView>
    </Screen>
  );
}

const CARD_W = 320;

export function Explore() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [sel, setSel] = useState<VenueId>("kbt");
  const [chips, setChips] = useState<string[]>(["Open now"]);
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const shown = PLACES.filter((p) => !p.full);
  const pick = (id: VenueId) => {
    setSel(id);
    const i = shown.findIndex((p) => p.id === id);
    if (i >= 0) list.current?.scrollTo({ x: i * (CARD_W + 10), animated: true });
  };
  const toggle = (c: string) =>
    setChips((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));
  return (
    <Screen>
      <MapImage />
      {PLACES.map((p) => (
        <PricePin
          key={p.id}
          label={p.full ? "Full" : rupees(p.from)}
          muted={p.full}
          selected={sel === p.id}
          onPress={p.full ? undefined : () => pick(p.id)}
          style={{ left: p.pin.x * width - 44, top: p.pin.y * height - 40, width: 88 }}
        />
      ))}
      <MeDot style={{ left: width * 0.38, top: height * 0.58 }} />
      <View style={{ position: "absolute", top: insets.top + 4, left: 0, right: 0, gap: 10 }}>
        <View style={{ paddingHorizontal: 16 }}>
          <SearchBar query="Football · Tonight" meta="8 turfs in this area · 6–7 PM" filters={1} />
        </View>
        <HScroll style={{ overflow: "visible" }}>
          {["Open now", "Floodlit", "Under ₹1,500", "Parking"].map((c) => (
            <Chip
              key={c}
              label={c}
              float
              icon={c === "Floodlit" ? "lightbulb" : undefined}
              selected={chips.includes(c)}
              onPress={() => toggle(c)}
            />
          ))}
        </HScroll>
        <Pressable
          style={{
            alignSelf: "center",
            height: 34,
            paddingHorizontal: 14,
            borderRadius: radius.full,
            backgroundColor: t.c.card,
            borderWidth: 1,
            borderColor: t.c.line,
            boxShadow: t.shadow2,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Icon name="arrows-clockwise" size={16} color={t.c.ink} />
          <Text style={{ fontFamily: face(600), fontSize: 13, color: t.c.ink }}>
            Search this area
          </Text>
        </Pressable>
      </View>
      <TabDock>
        <View style={{ alignSelf: "flex-end", marginRight: 16, marginBottom: 14, gap: 10 }}>
          <IconBtn name="list" label="List view" kind="float" onPress={() => go("home")} />
          <IconBtn name="locate" label="Go to my location" kind="float" fill color={t.c.info} />
        </View>
        <ScrollView
          ref={list}
          horizontal
          snapToInterval={CARD_W + 10}
          decelerationRate="fast"
          style={{ flexGrow: 0, marginBottom: 14 }}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
          onMomentumScrollEnd={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / (CARD_W + 10));
            if (shown[i]) setSel(shown[i].id);
          }}
        >
          {shown.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => go("venue", { id: p.id })}
              style={{
                width: CARD_W,
                flexDirection: "row",
                gap: 12,
                padding: 10,
                borderRadius: radius.lg,
                backgroundColor: t.c.card,
                borderWidth: 1,
                borderColor: sel === p.id ? t.c.ink : t.c.line,
                boxShadow: t.shadow2,
              }}
            >
              <Image
                source={p.photo}
                style={{ width: 92, height: 92, borderRadius: radius.md }}
                contentFit="cover"
              />
              <View style={{ flex: 1, justifyContent: "center", gap: 2 }}>
                <Txt v="label" style={{ fontSize: 16, lineHeight: 22 }} lines={1}>
                  {p.name}
                </Txt>
                <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
                  {p.area} · {p.km}
                </Txt>
                {p.note && (
                  <Txt v="callout" c="brand" style={{ fontFamily: face(600) }} lines={1}>
                    {p.note}
                  </Txt>
                )}
                <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
                  <Txt v="callout" style={{ fontFamily: face(700) }} num>
                    {rupees(p.from)}
                  </Txt>{" "}
                  /hr
                </Txt>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      </TabDock>
    </Screen>
  );
}
