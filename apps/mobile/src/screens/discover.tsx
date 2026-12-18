import { Image } from "expo-image";
import { useRef, useState, type ComponentRef } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { SportId, VenueId } from "@/data";

import { HERE, PLACES, SPORTS, rupees, sportImg, type Place } from "../data";
import { Icon } from "../icons";
import { SearchBar } from "../search";
import { face, radius, type, useTheme } from "../theme";
import {
  Avatars,
  Chip,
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

function NextGame() {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => go("booking")}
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
            DEC
          </Text>
          <Text style={{ fontFamily: face(700), fontSize: 22, lineHeight: 24, color: "#121412" }}>
            18
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: face(700), fontSize: 17, lineHeight: 22, color: t.c.onPitch }}>
            Kickback Turf
          </Text>
          <Text style={[type.caption, { color: t.c.onPitch }]}>
            Tonight · 6:00 PM · Pitch A, 5-a-side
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
          In 3h 20m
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
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Avatars
            size={26}
            ring={t.c.pitch}
            people={[
              { initials: "AK", tone: 0 },
              { initials: "RS", tone: 1 },
              { initials: "AD", tone: 2 },
            ]}
          />
          <Text style={{ fontFamily: face(600), fontSize: 13, color: t.c.onPitch }}>
            3 of 5 paid
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Text style={{ fontFamily: face(600), fontSize: 13, color: t.c.onPitch }}>Ticket</Text>
          <Icon name="arrow-right" size={16} color={t.c.onPitch} />
        </View>
      </View>
    </Pressable>
  );
}

export function VenueCard({
  place,
  width,
  saved: initial = false,
}: {
  place: Place;
  width?: number;
  saved?: boolean;
}) {
  const t = useTheme();
  const [saved, setSaved] = useState(initial);
  return (
    <Pressable onPress={() => go("venue", { id: place.id })} style={{ width, gap: 10 }}>
      <View
        style={{
          aspectRatio: 4 / 3,
          borderRadius: radius.lg,
          overflow: "hidden",
          backgroundColor: t.c.fill,
        }}
      >
        <Image source={place.photo} style={{ flex: 1 }} contentFit="cover" />
        {place.badge && (
          <View style={{ position: "absolute", top: 12, left: 12 }}>
            <PhotoBadge label={place.badge} />
          </View>
        )}
        <View style={{ position: "absolute", top: 10, right: 10 }}>
          <IconBtn
            name="heart"
            label={saved ? `Remove ${place.name} from saved` : `Save ${place.name}`}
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
          {place.name}
        </Txt>
        <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }} lines={1}>
          {place.sports} · {place.area} · {place.km}
        </Txt>
        <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
          From{" "}
          <Text style={{ fontFamily: face(700), color: t.c.ink, fontVariant: ["tabular-nums"] }}>
            {rupees(place.from)}
          </Text>{" "}
          /hr
        </Txt>
      </View>
    </Pressable>
  );
}

export function CompactVenue({ place }: { place: Place }) {
  return (
    <Pressable
      onPress={() => go("venue", { id: place.id })}
      style={{ flexDirection: "row", alignItems: "center", gap: 14 }}
    >
      <Image
        source={place.photo}
        style={{ width: 88, height: 88, borderRadius: radius.md }}
        contentFit="cover"
      />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt v="label" style={{ fontSize: 16, lineHeight: 22 }}>
          {place.name}
        </Txt>
        <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
          {place.area} · {place.km}
        </Txt>
        <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
          From{" "}
          <Txt v="callout" style={{ fontFamily: face(700) }} num>
            {rupees(place.from)}
          </Txt>{" "}
          /hr
        </Txt>
      </View>
    </Pressable>
  );
}

export function Home() {
  const t = useTheme();
  const scroll = useTabScroll(6);
  const [sport, setSport] = useState<SportId | "all">("all");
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
          <View>
            <Txt v="caption" c="ink2">
              Playing near
            </Txt>
            <Pressable
              onPress={() => go("location")}
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Text style={[type.title3, { fontFamily: face(700), color: t.c.ink }]}>
                {HERE.area}, {HERE.city}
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
          {SPORTS.slice(0, 6).map((s) => (
            <Chip
              key={s.id}
              label={s.name === "Box cricket" ? "Cricket" : s.name}
              img={sportImg(s.id)}
              selected={sport === s.id}
              onPress={() => setSport(s.id)}
            />
          ))}
        </HScroll>
        <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
          <NextGame />
        </View>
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
          <Pressable onPress={() => go("explore")}>
            <Txt v="label" c="brand">
              See all
            </Txt>
          </Pressable>
        </View>
        <HScroll gap={12}>
          {PLACES.slice(0, 3).map((p) => (
            <VenueCard key={p.id} place={p} width={272} />
          ))}
        </HScroll>
        <Txt v="title2" style={{ paddingHorizontal: 20, marginTop: 32, marginBottom: 14 }}>
          More in {HERE.city}
        </Txt>
        <View style={{ paddingHorizontal: 20, gap: 16 }}>
          {PLACES.slice(3).map((p) => (
            <CompactVenue key={p.id} place={p} />
          ))}
        </View>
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
