import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Animated, Linking, Pressable, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PHOTOS } from "@/data/images";

import { EVENING, PLACES, rupees } from "../data";
import { Icon, type IconName } from "../icons";
import { face, radius, type, useTheme } from "../theme";
import {
  Badge,
  BookingBar,
  Btn,
  Group,
  IconBtn,
  IconGroup,
  LIQUID,
  MapImage,
  PhotoBadge,
  Row,
  Screen,
  ScrollView,
  Tabs,
  Txt,
  VenuePin,
  go,
  back,
} from "../ui";
import { SlotTile } from "./book";

const HERO = 322;

type TabKey = "book" | "about" | "rules" | "location";

const TABS = [
  ["book", "Book"],
  ["about", "About"],
  ["rules", "Rules"],
  ["location", "Location"],
] as const;

function Fact({ icon, title, sub }: { icon: IconName; title: string; sub: string }) {
  const t = useTheme();
  return (
    <View
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        padding: 12,
        borderRadius: radius.md,
        backgroundColor: t.c.surface,
      }}
    >
      <Icon name={icon} size={22} color={t.c.ink} />
      <View style={{ flex: 1 }}>
        <Txt v="callout" lines={1}>
          {title}
        </Txt>
        <Txt v="caption" c="ink2" style={{ fontSize: 12, lineHeight: 16 }} lines={1}>
          {sub}
        </Txt>
      </View>
    </View>
  );
}

function Rule({ icon, title, sub }: { icon: IconName; title: string; sub: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", gap: 14 }}>
      <Icon name={icon} size={24} color={t.c.ink} />
      <View style={{ flex: 1 }}>
        <Txt v="label">{title}</Txt>
        <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
          {sub}
        </Txt>
      </View>
    </View>
  );
}

function H({ children, top = 26 }: { children: string; top?: number }) {
  return (
    <Txt v="title3" style={{ fontFamily: face(700), marginTop: top, marginBottom: 12 }}>
      {children}
    </Txt>
  );
}

function BookTab() {
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 10 }}>
        <Txt v="label">Open today</Txt>
        <Txt v="caption" c="ink2">
          Thu 18 Dec
        </Txt>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {EVENING.map((s) => (
          <SlotTile key={s.at} slot={s} onPress={() => go("checkout")} />
        ))}
      </View>
      <Btn
        label="See all days and times"
        kind="secondary"
        size="md"
        block
        style={{ marginTop: 16 }}
        onPress={() => go("slots")}
      />
    </View>
  );
}

function AboutTab() {
  const t = useTheme();
  const amen: [IconName, string, boolean][] = [
    ["lightbulb", "Floodlights", true],
    ["car", "Free parking", true],
    ["shower", "Showers", true],
    ["drop", "Drinking water", true],
    ["first-aid", "First aid", true],
    ["coffee", "Cafe", false],
  ];
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>
      <Txt style={{ lineHeight: 23 }}>
        Two floodlit astro pitches on the roof of Sector 52 Market, built for 5 and 7-a-side, with a
        netted cricket box beside them. Bibs, balls and stumps are free at the desk.
      </Txt>
      <H>Pitches</H>
      <Group>
        <Row
          first
          title="Pitch A · 5-a-side"
          sub="40 × 20 m · Astro turf · Up to 14 players"
          value="₹1,400"
        />
        <Row
          title="Pitch B · 7-a-side"
          sub="55 × 35 m · Astro turf · Up to 18 players"
          value="₹2,200"
        />
        <Row title="Cricket box" sub="28 × 12 m · Nets all round · 6-a-side" value="₹1,200" />
      </Group>
      <H>Facilities</H>
      <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 14 }}>
        {amen.map(([icon, label, on]) => (
          <View
            key={label}
            style={{ width: "50%", flexDirection: "row", alignItems: "center", gap: 10 }}
          >
            <Icon name={icon} size={22} color={on ? t.c.ink : t.c.ink3} />
            <Txt c={on ? "ink" : "ink2"} strike={!on}>
              {label}
            </Txt>
          </View>
        ))}
      </View>
      <H>Opening hours</H>
      <View style={{ gap: 8 }}>
        {[
          ["Today, Thu", "6:00 AM – 1:00 AM", true],
          ["Mon – Fri", "6:00 AM – 1:00 AM", false],
          ["Sat – Sun", "5:00 AM – 1:00 AM", false],
          ["Peak pricing", "6–10 PM, and all weekend", false],
        ].map(([k, v, today]) => (
          <View key={k as string} style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Txt c={today ? "ink" : "ink2"} style={today ? { fontFamily: face(700) } : undefined}>
              {k}
            </Txt>
            <Txt num style={{ fontFamily: face(today ? 700 : 500) }}>
              {v}
            </Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

function RulesTab() {
  const t = useTheme();
  const bands: [number, string, string, string][] = [
    [1.2, t.c.brand, "Full refund", "6 h or more"],
    [1, t.c.warning, "50% back", "2 to 6 h"],
    [0.7, t.c.danger, "None", "Under 2 h"],
  ];
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>
      <Group style={{ padding: 16 }}>
        <Txt v="title3" style={{ fontFamily: face(700) }}>
          Cancellation
        </Txt>
        <Txt v="caption" c="ink2" style={{ marginTop: 2, marginBottom: 14 }}>
          Counted back from your slot&apos;s start time
        </Txt>
        <View style={{ flexDirection: "row", gap: 3 }}>
          {bands.map(([f, c], i) => (
            <View
              key={i}
              style={{
                flex: f,
                height: 8,
                backgroundColor: c,
                borderTopLeftRadius: i === 0 ? 4 : 2,
                borderBottomLeftRadius: i === 0 ? 4 : 2,
                borderTopRightRadius: i === 2 ? 4 : 2,
                borderBottomRightRadius: i === 2 ? 4 : 2,
              }}
            />
          ))}
        </View>
        <View style={{ flexDirection: "row", gap: 3, marginTop: 8 }}>
          {bands.map(([f, , title, sub]) => (
            <View key={title} style={{ flex: f }}>
              <Txt v="label" style={{ fontSize: 14, lineHeight: 18, fontFamily: face(700) }}>
                {title}
              </Txt>
              <Txt v="caption" c="ink2" style={{ fontSize: 12, lineHeight: 16 }}>
                {sub}
              </Txt>
            </View>
          ))}
        </View>
      </Group>
      <H>House rules</H>
      <View style={{ gap: 16 }}>
        <Rule
          icon="sneaker"
          title="Turf shoes or trainers only"
          sub="Metal studs tear the astro."
        />
        <Rule
          icon="countdown"
          title="Arrive 10 minutes early"
          sub="Your slot ends on time, even if you start late."
        />
        <Rule
          icon="users-four"
          title="Up to 14 players on Pitch A"
          sub="18 on Pitch B. The desk counts heads."
        />
        <Rule icon="no-smoking" title="No smoking or alcohol" sub="Anywhere inside the venue." />
        <Rule icon="rain" title="Rain or a power cut" sub="Unplayed time comes back as credit." />
      </View>
    </View>
  );
}

function LocationTab() {
  const t = useTheme();
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 18, gap: 18 }}>
      <View
        style={{
          height: 200,
          borderRadius: radius.lg,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: t.c.line,
        }}
      >
        <MapImage />
        <VenuePin style={{ left: "50%", top: "56%" }} />
        <View style={{ position: "absolute", right: 10, bottom: 10 }}>
          <PhotoBadge label="Open in Maps" icon="arrow-square-out" />
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
        <Icon name="pin" size={22} color={t.c.ink} />
        <View style={{ flex: 1 }}>
          <Txt v="label">Roof, Sector 52 Market</Txt>
          <Txt v="caption" c="ink2">
            Sector 52, Gurugram, Haryana 122003
          </Txt>
        </View>
        <IconBtn name="copy" label="Copy address" kind="tonal" small />
      </View>
      <View style={{ gap: 14 }}>
        <Rule icon="car" title="2.4 km · about 9 min" sub="Free parking on levels 2 and 3." />
        <Rule
          icon="train"
          title="Sector 53–54 Rapid Metro"
          sub="8 min walk along Golf Course Road."
        />
        <Rule
          icon="walk"
          title="Take the ramp behind the market"
          sub="Follow the green signs to the roof."
        />
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Btn
          label="Directions"
          icon="directions"
          kind="secondary"
          size="md"
          style={{ flex: 1 }}
          onPress={() => Linking.openURL("https://maps.google.com/?q=Sector+52+Gurugram")}
        />
        <Btn label="Call venue" icon="phone" kind="secondary" size="md" style={{ flex: 1 }} />
      </View>
    </View>
  );
}

export function Venue() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const params = useLocalSearchParams<{ id?: string; tab?: string }>();
  const place = PLACES.find((p) => p.id === params.id) ?? PLACES[0];
  const photos = PHOTOS[place.id];
  const initial = (TABS.find(([k]) => k === params.tab)?.[0] ?? "book") as TabKey;
  const [tab, setTab] = useState<TabKey>(initial);
  const [page, setPage] = useState(0);
  const [saved, setSaved] = useState(false);
  const [tabsY, setTabsY] = useState(0);
  const [stuck, setStuck] = useState(false);
  const [scrollY] = useState(() => new Animated.Value(0));
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const lastY = useRef(0);
  const jump = useRef(initial !== "book");
  const navH = insets.top + 52;
  const stickAt = Math.max(tabsY - navH, 1);
  const navOpacity = scrollY.interpolate({
    inputRange: [HERO - navH - 60, HERO - navH],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      lastY.current = value;
      const s = value >= stickAt - 1;
      setStuck((cur) => (cur === s ? cur : s));
    });
    return () => scrollY.removeListener(id);
  }, [scrollY, stickAt]);
  const pickTab = (k: TabKey) => {
    setTab(k);
    if (lastY.current < stickAt) scroller.current?.scrollTo({ y: stickAt, animated: true });
  };
  return (
    <Screen lightStatus={!stuck}>
      <Animated.ScrollView
        ref={scroller}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: 140 }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: true,
        })}
      >
        <View style={{ height: HERO, backgroundColor: t.c.fill }}>
          <ScrollView
            horizontal
            pagingEnabled
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          >
            {photos.map((src, i) => (
              <Image key={i} source={src} style={{ width, height: HERO }} contentFit="cover" />
            ))}
          </ScrollView>
          <View style={{ position: "absolute", right: 16, bottom: 40 }}>
            <PhotoBadge label={`${page + 1} / ${photos.length}`} />
          </View>
        </View>
        <View
          style={{
            marginTop: -24,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            backgroundColor: t.c.canvas,
            paddingHorizontal: 20,
            paddingTop: 20,
          }}
        >
          <Txt v="title1">{place.name}</Txt>
          <Txt c="ink2" style={{ marginTop: 4 }}>
            {place.sports} · {place.area} · {place.km}
          </Txt>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 12, alignItems: "center" }}>
            <Badge tone="success" label="Open till 1 AM" />
            <Badge label="Instant booking" />
            <Pressable
              onPress={() => go("reviews")}
              hitSlop={8}
              style={{ flexDirection: "row", alignItems: "center", gap: 4, marginLeft: "auto" }}
            >
              <Icon name="star" size={14} fill color={t.c.star} />
              <Txt v="label" style={{ fontSize: 14 }}>
                4.6
              </Txt>
              <Txt v="caption" c="ink2" style={{ textDecorationLine: "underline" }}>
                208 reviews
              </Txt>
            </Pressable>
          </View>
          <View style={{ gap: 10, marginTop: 18 }}>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Fact icon="lightbulb" title="Floodlit" sub="LED, till 1 AM" />
              <Fact icon="car" title="Parking" sub="Free, 20 cars" />
            </View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Fact icon="shower" title="Changing room" sub="With showers" />
              <Fact icon="ball" title="Balls and bibs" sub="On request" />
            </View>
          </View>
        </View>
        <View
          style={{ marginTop: 20 }}
          onLayout={(e) => {
            const y = e.nativeEvent.layout.y;
            setTabsY(y);
            if (jump.current) {
              jump.current = false;
              requestAnimationFrame(() =>
                scroller.current?.scrollTo({ y: Math.max(y - navH, 1), animated: false }),
              );
            }
          }}
        >
          <Tabs items={TABS} value={tab} onChange={pickTab} />
        </View>
        <View style={{ minHeight: height - navH - 45 }}>
          {tab === "book" && <BookTab />}
          {tab === "about" && <AboutTab />}
          {tab === "rules" && <RulesTab />}
          {tab === "location" && <LocationTab />}
        </View>
      </Animated.ScrollView>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
        <Animated.View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: navH,
            backgroundColor: t.c.canvas,
            opacity: navOpacity,
          }}
        />
        <View
          style={{
            height: 52,
            marginTop: insets.top,
            paddingHorizontal: 16,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <IconBtn
            name="caret-left"
            label="Back"
            kind={stuck && !LIQUID ? "card" : "glass"}
            onPress={back}
          />
          <Animated.View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: 104,
              right: 104,
              alignItems: "center",
              opacity: navOpacity,
            }}
          >
            <Text style={[type.label, { fontSize: 17, color: t.c.ink }]} numberOfLines={1}>
              {place.name}
            </Text>
          </Animated.View>
          <IconGroup
            kind={stuck && !LIQUID ? "card" : "glass"}
            items={[
              { name: "share", label: "Share" },
              {
                name: "heart",
                label: saved ? "Saved" : "Save",
                fill: saved,
                color: saved ? t.c.danger : undefined,
                onPress: () => setSaved((s) => !s),
              },
            ]}
          />
        </View>
        {stuck && <Tabs items={TABS} value={tab} onChange={pickTab} />}
      </View>
      <BookingBar
        price={rupees(place.from)}
        unit="/hr"
        sub={tab === "rules" ? "Free cancellation till 6 h before" : "Peak 6–10 PM ₹1,800"}
        cta="Book slot"
        onPress={() => go("slots")}
      />
    </Screen>
  );
}
