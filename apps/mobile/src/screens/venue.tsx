import type { VenuePage } from "@yoorker/contracts";
import * as Clipboard from "expo-clipboard";
import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Linking,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PHOTOS } from "@/data/images";

import { messageOf } from "../api/client";
import { useVenuePage } from "../api/queries";
import { EVENING, PLACES, rupees, sportImg, type Place, type Slot } from "../data";
import {
  amenityIcon,
  clock,
  courtLabel,
  distance,
  localDate,
  metersBetween,
  paiseToRupees,
  shortDate,
  sportId,
  sportList,
} from "../format";
import { Icon, type IconName } from "../icons";
import { StateIcon } from "../kit";
import { useHere } from "../location";
import { face, radius, type, useTheme } from "../theme";
import { cheapest, lengthsFor, useTimes, venueSports } from "../times";
import {
  Badge,
  BookingBar,
  Btn,
  Group,
  IconBtn,
  IconGroup,
  LIQUID,
  MapImage,
  NavBar,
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
import { VenuePhoto } from "./discover";

const HERO = 322;

type TabKey = "book" | "about" | "rules" | "location";

const TABS = [
  ["book", "Book"],
  ["about", "About"],
  ["rules", "Rules"],
  ["location", "Location"],
] as const;

type Note = { icon: IconName; title: string; sub?: string };

type VenueModel = {
  name: string;
  line: string;
  photos: (number | string)[];
  art: number | null;
  badges: { label: string; tone?: "success" }[];
  rating: { value: string; count: string } | null;
  facts: Note[];
  about: {
    text: string | null;
    courts: { title: string; sub: string; value: string | null }[];
    facilities: { icon: IconName; label: string; on: boolean }[];
    hours: { label: string; value: string; today: boolean }[];
  };
  rules: { policy: boolean; house: Note[] };
  where: { title: string; sub: string; notes: Note[]; directions: string; call: boolean };
  price: { from: string | null; sub: string; rulesSub: string };
  book: () => void;
};

const SURFACE: Record<VenuePage["courts"][number]["surface"], string> = {
  ARTIFICIAL_TURF: "Artificial turf",
  NATURAL_GRASS: "Natural grass",
  HARD_COURT: "Hard court",
  SYNTHETIC: "Synthetic",
  WOODEN: "Wooden floor",
  CLAY: "Clay",
};

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function Fact({ icon, title, sub }: Note) {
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
        {sub && (
          <Txt v="caption" c="ink2" style={{ fontSize: 12, lineHeight: 16 }} lines={1}>
            {sub}
          </Txt>
        )}
      </View>
    </View>
  );
}

function Rule({ icon, title, sub }: Note) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", gap: 14 }}>
      <Icon name={icon} size={24} color={t.c.ink} />
      <View style={{ flex: 1 }}>
        <Txt v="label">{title}</Txt>
        {sub && (
          <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
            {sub}
          </Txt>
        )}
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

function SampleBookTab() {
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

function LiveBookTab({ venue }: { venue: VenuePage }) {
  const sport = venueSports(venue)[0];
  const minutes = lengthsFor(venue, sport).includes(60) ? 60 : lengthsFor(venue, sport)[0];
  const today = localDate(new Date(), venue.timezone);
  const { times, loading, error } = useTimes(venue, today, minutes ?? 60, sport);
  const open = times.filter((o) => o.free.length > 0);
  const pick = (startsAt?: string) =>
    go("slots", {
      slug: venue.slug,
      date: today,
      ...(sport && { sport }),
      ...(minutes && { minutes: String(minutes) }),
      ...(startsAt && { start: startsAt }),
    });
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 10 }}>
        <Txt v="label">{open.length > 0 ? "Open today" : "Today"}</Txt>
        <Txt v="caption" c="ink2">
          {shortDate(today)}
        </Txt>
      </View>
      {loading ? (
        <ActivityIndicator style={{ marginVertical: 24 }} />
      ) : error ? (
        <Txt c="danger">{error}</Txt>
      ) : open.length === 0 ? (
        <Txt c="ink2">No times left today. Pick another day.</Txt>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {open.slice(0, 9).map((o) => {
            const price = cheapest(o);
            const slot: Slot = {
              at: clock(o.start),
              price: price === null ? 0 : price / 100,
              state: o.free.length === 1 && o.courts > 1 ? "few" : "open",
            };
            return <SlotTile key={o.startsAt} slot={slot} onPress={() => pick(o.startsAt)} />;
          })}
        </View>
      )}
      <Btn
        label="See all days and times"
        kind="secondary"
        size="md"
        block
        style={{ marginTop: 16 }}
        onPress={() => pick()}
      />
    </View>
  );
}

function AboutTab({ about }: { about: VenueModel["about"] }) {
  const t = useTheme();
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>
      {about.text && <Txt style={{ lineHeight: 23 }}>{about.text}</Txt>}
      <H top={about.text ? 26 : 0}>{about.courts.length === 1 ? "Court" : "Courts"}</H>
      <Group>
        {about.courts.map((c, i) => (
          <Row
            key={c.title}
            first={i === 0}
            title={c.title}
            sub={c.sub}
            value={c.value ?? undefined}
          />
        ))}
      </Group>
      {about.facilities.length > 0 && (
        <>
          <H>Facilities</H>
          <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 14 }}>
            {about.facilities.map(({ icon, label, on }) => (
              <View
                key={label}
                style={{ width: "50%", flexDirection: "row", alignItems: "center", gap: 10 }}
              >
                <Icon name={icon} size={22} color={on ? t.c.ink : t.c.ink3} />
                <Txt c={on ? "ink" : "ink2"} strike={!on} style={{ flex: 1 }}>
                  {label}
                </Txt>
              </View>
            ))}
          </View>
        </>
      )}
      {about.hours.length > 0 && (
        <>
          <H>Opening hours</H>
          <View style={{ gap: 8 }}>
            {about.hours.map(({ label, value, today }) => (
              <View key={label} style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Txt
                  c={today ? "ink" : "ink2"}
                  style={today ? { fontFamily: face(700) } : undefined}
                >
                  {label}
                </Txt>
                <Txt num style={{ fontFamily: face(today ? 700 : 500) }}>
                  {value}
                </Txt>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

function RulesTab({ rules }: { rules: VenueModel["rules"] }) {
  const t = useTheme();
  const bands: [number, string, string, string][] = [
    [1.2, t.c.brand, "Full refund", "6 h or more"],
    [1, t.c.warning, "50% back", "2 to 6 h"],
    [0.7, t.c.danger, "None", "Under 2 h"],
  ];
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>
      {rules.policy && (
        <Group style={{ padding: 16, marginBottom: 8 }}>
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
      )}
      <H top={rules.policy ? 18 : 0}>House rules</H>
      {rules.house.length > 0 ? (
        <View style={{ gap: 16 }}>
          {rules.house.map((r) => (
            <Rule key={r.title} {...r} />
          ))}
        </View>
      ) : (
        <Txt c="ink2">The venue hasn&apos;t added any rules yet.</Txt>
      )}
    </View>
  );
}

function LocationTab({ where }: { where: VenueModel["where"] }) {
  const t = useTheme();
  const open = () => Linking.openURL(where.directions).catch(() => undefined);
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 18, gap: 18 }}>
      <Pressable
        onPress={open}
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
      </Pressable>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
        <Icon name="pin" size={22} color={t.c.ink} />
        <View style={{ flex: 1 }}>
          <Txt v="label">{where.title}</Txt>
          <Txt v="caption" c="ink2">
            {where.sub}
          </Txt>
        </View>
        <IconBtn
          name="copy"
          label="Copy address"
          kind="tonal"
          small
          onPress={() => void Clipboard.setStringAsync(`${where.title}, ${where.sub}`)}
        />
      </View>
      {where.notes.length > 0 && (
        <View style={{ gap: 14 }}>
          {where.notes.map((n) => (
            <Rule key={n.title} {...n} />
          ))}
        </View>
      )}
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Btn
          label="Directions"
          icon="directions"
          kind="secondary"
          size="md"
          style={{ flex: 1 }}
          onPress={open}
        />
        {where.call && (
          <Btn label="Call venue" icon="phone" kind="secondary" size="md" style={{ flex: 1 }} />
        )}
      </View>
    </View>
  );
}

function sampleModel(place: Place): VenueModel {
  return {
    name: place.name,
    line: `${place.sports} · ${place.area} · ${place.km}`,
    photos: PHOTOS[place.id],
    art: null,
    badges: [{ label: "Open till 1 AM", tone: "success" }, { label: "Instant booking" }],
    rating: { value: "4.6", count: "208 reviews" },
    facts: [
      { icon: "lightbulb", title: "Floodlit", sub: "LED, till 1 AM" },
      { icon: "car", title: "Parking", sub: "Free, 20 cars" },
      { icon: "shower", title: "Changing room", sub: "With showers" },
      { icon: "ball", title: "Balls and bibs", sub: "On request" },
    ],
    about: {
      text: "Two floodlit astro pitches on the roof of Sector 52 Market, built for 5 and 7-a-side, with a netted cricket box beside them. Bibs, balls and stumps are free at the desk.",
      courts: [
        {
          title: "Pitch A · 5-a-side",
          sub: "40 × 20 m · Astro turf · Up to 14 players",
          value: "₹1,400",
        },
        {
          title: "Pitch B · 7-a-side",
          sub: "55 × 35 m · Astro turf · Up to 18 players",
          value: "₹2,200",
        },
        { title: "Cricket box", sub: "28 × 12 m · Nets all round · 6-a-side", value: "₹1,200" },
      ],
      facilities: [
        { icon: "lightbulb", label: "Floodlights", on: true },
        { icon: "car", label: "Free parking", on: true },
        { icon: "shower", label: "Showers", on: true },
        { icon: "drop", label: "Drinking water", on: true },
        { icon: "first-aid", label: "First aid", on: true },
        { icon: "coffee", label: "Cafe", on: false },
      ],
      hours: [
        { label: "Today, Thu", value: "6:00 AM – 1:00 AM", today: true },
        { label: "Mon – Fri", value: "6:00 AM – 1:00 AM", today: false },
        { label: "Sat – Sun", value: "5:00 AM – 1:00 AM", today: false },
        { label: "Peak pricing", value: "6–10 PM, and all weekend", today: false },
      ],
    },
    rules: {
      policy: true,
      house: [
        {
          icon: "sneaker",
          title: "Turf shoes or trainers only",
          sub: "Metal studs tear the astro.",
        },
        {
          icon: "countdown",
          title: "Arrive 10 minutes early",
          sub: "Your slot ends on time, even if you start late.",
        },
        {
          icon: "users-four",
          title: "Up to 14 players on Pitch A",
          sub: "18 on Pitch B. The desk counts heads.",
        },
        { icon: "no-smoking", title: "No smoking or alcohol", sub: "Anywhere inside the venue." },
        { icon: "rain", title: "Rain or a power cut", sub: "Unplayed time comes back as credit." },
      ],
    },
    where: {
      title: "Roof, Sector 52 Market",
      sub: "Sector 52, Gurugram, Haryana 122003",
      notes: [
        { icon: "car", title: "2.4 km · about 9 min", sub: "Free parking on levels 2 and 3." },
        {
          icon: "train",
          title: "Sector 53–54 Rapid Metro",
          sub: "8 min walk along Golf Course Road.",
        },
        {
          icon: "walk",
          title: "Take the ramp behind the market",
          sub: "Follow the green signs to the roof.",
        },
      ],
      directions: "https://maps.google.com/?q=Sector+52+Gurugram",
      call: true,
    },
    price: {
      from: rupees(place.from),
      sub: "Peak 6–10 PM ₹1,800",
      rulesSub: "Free cancellation till 6 h before",
    },
    book: () => go("slots"),
  };
}

const minuteOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

const timeOf = (minute: number) => {
  const m = minute % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

function hoursOf(venue: VenuePage, today: string) {
  const todayIso = ((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
  return WEEKDAYS.map((name, i) => {
    const weekday = i + 1;
    const spans = venue.courts
      .flatMap((c) => c.days.find((d) => d.weekday === weekday)?.windows ?? [])
      .map((w) => {
        const opens = minuteOf(w.opens);
        const closes = minuteOf(w.closes);
        return [opens, closes <= opens ? closes + 1440 : closes] as const;
      });
    const opens = Math.min(...spans.map(([o]) => o));
    const closes = Math.max(...spans.map(([, c]) => c));
    const value =
      spans.length === 0
        ? "Closed"
        : closes - opens >= 1440
          ? "Open 24 hours"
          : `${clock(timeOf(opens))} – ${clock(timeOf(closes))}`;
    return {
      label: weekday === todayIso ? `Today, ${name.slice(0, 3)}` : name,
      value,
      today: weekday === todayIso,
    };
  });
}

function liveModel(venue: VenuePage, meters: number | null): VenueModel {
  const sports = venueSports(venue);
  const today = localDate(new Date(), venue.timezone);
  const prices = venue.courts
    .map((c) => c.fromPricePerHourPaise)
    .filter((p): p is number => p !== null);
  const from = prices.length > 0 ? paiseToRupees(Math.min(...prices)) : null;
  const area = venue.locality ?? venue.city.name;
  const first = sports[0];
  return {
    name: venue.name,
    line: [sportList(sports), area, meters === null ? null : distance(meters)]
      .filter(Boolean)
      .join(" · "),
    photos: venue.photos,
    art: first ? sportImg(sportId(first)) : null,
    badges: [{ label: "Instant booking" }],
    rating: null,
    facts: venue.amenities.slice(0, 4).map((a) => ({ icon: amenityIcon(a), title: a })),
    about: {
      text: null,
      courts: venue.courts.map((c) => ({
        title: courtLabel(c.name),
        sub: `${sportList(c.sports)} · ${SURFACE[c.surface]} · Up to ${c.capacity} players`,
        value:
          c.fromPricePerHourPaise === null ? null : `${paiseToRupees(c.fromPricePerHourPaise)}/hr`,
      })),
      facilities: venue.amenities.map((a) => ({ icon: amenityIcon(a), label: a, on: true })),
      hours: hoursOf(venue, today),
    },
    rules: { policy: false, house: venue.rules.map((r) => ({ icon: "info", title: r })) },
    where: {
      title: venue.address,
      sub: [venue.locality, venue.city.name, venue.city.state].filter(Boolean).join(", "),
      notes:
        meters === null
          ? []
          : [
              {
                icon: "car",
                title: `${distance(meters)} away`,
                sub: "As the crow flies from you.",
              },
            ],
      directions: `https://www.google.com/maps/dir/?api=1&destination=${venue.location.lat},${venue.location.lng}`,
      call: false,
    },
    price: {
      from,
      sub: `${venue.courts.length} ${venue.courts.length === 1 ? "court" : "courts"} · book instantly`,
      rulesSub: "Read the rules before you book",
    },
    book: () => go("slots", { slug: venue.slug, ...(first && { sport: first }) }),
  };
}

function VenueView({ model, live }: { model: VenueModel; live: VenuePage | null }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const params = useLocalSearchParams<{ tab?: string }>();
  const photos = model.photos;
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
          {photos.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              onMomentumScrollEnd={(e) =>
                setPage(Math.round(e.nativeEvent.contentOffset.x / width))
              }
            >
              {photos.map((src, i) => (
                <Image
                  key={i}
                  source={typeof src === "string" ? { uri: src } : src}
                  style={{ width, height: HERO }}
                  contentFit="cover"
                />
              ))}
            </ScrollView>
          ) : (
            <VenuePhoto photo={null} art={model.art} style={{ width, height: HERO }} />
          )}
          {photos.length > 1 && (
            <View style={{ position: "absolute", right: 16, bottom: 40 }}>
              <PhotoBadge label={`${page + 1} / ${photos.length}`} />
            </View>
          )}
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
          <Txt v="title1">{model.name}</Txt>
          <Txt c="ink2" style={{ marginTop: 4 }}>
            {model.line}
          </Txt>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 12, alignItems: "center" }}>
            {model.badges.map((b) => (
              <Badge key={b.label} tone={b.tone} label={b.label} />
            ))}
            {model.rating && (
              <Pressable
                onPress={() => go("reviews")}
                hitSlop={8}
                style={{ flexDirection: "row", alignItems: "center", gap: 4, marginLeft: "auto" }}
              >
                <Icon name="star" size={14} fill color={t.c.star} />
                <Txt v="label" style={{ fontSize: 14 }}>
                  {model.rating.value}
                </Txt>
                <Txt v="caption" c="ink2" style={{ textDecorationLine: "underline" }}>
                  {model.rating.count}
                </Txt>
              </Pressable>
            )}
          </View>
          {model.facts.length > 0 && (
            <View style={{ gap: 10, marginTop: 18 }}>
              {[0, 2].map((at) =>
                model.facts.length > at ? (
                  <View key={at} style={{ flexDirection: "row", gap: 10 }}>
                    {model.facts.slice(at, at + 2).map((f) => (
                      <Fact key={f.title} {...f} />
                    ))}
                    {model.facts.length === at + 1 && <View style={{ flex: 1 }} />}
                  </View>
                ) : null,
              )}
            </View>
          )}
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
          {tab === "book" && (live ? <LiveBookTab venue={live} /> : <SampleBookTab />)}
          {tab === "about" && <AboutTab about={model.about} />}
          {tab === "rules" && <RulesTab rules={model.rules} />}
          {tab === "location" && <LocationTab where={model.where} />}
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
              {model.name}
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
        price={model.price.from ?? undefined}
        unit={model.price.from ? "/hr" : undefined}
        sub={tab === "rules" ? model.price.rulesSub : model.price.sub}
        cta="Book slot"
        onPress={model.book}
      />
    </Screen>
  );
}

function LiveVenue({ slug, meters }: { slug: string; meters: number | null }) {
  const insets = useSafeAreaInsets();
  const here = useHere();
  const venue = useVenuePage(slug);
  if (!venue.data) {
    return (
      <Screen>
        <View style={{ paddingTop: insets.top }}>
          <NavBar />
        </View>
        {venue.isError ? (
          <View style={{ paddingHorizontal: 24, paddingTop: 24, gap: 12 }}>
            <StateIcon icon="cloud-warning" tone="warning" size={64} />
            <Txt v="title2">Couldn&apos;t open this venue</Txt>
            <Txt c="ink2">{messageOf(venue.error)}</Txt>
            <Btn
              label="Try again"
              icon="retry"
              size="md"
              style={{ alignSelf: "flex-start" }}
              onPress={() => void venue.refetch()}
            />
          </View>
        ) : (
          <ActivityIndicator style={{ marginTop: 48 }} />
        )}
      </Screen>
    );
  }
  const away = meters ?? (here.here ? metersBetween(here.here, venue.data.location) : null);
  return <VenueView model={liveModel(venue.data, away)} live={venue.data} />;
}

export function Venue() {
  const params = useLocalSearchParams<{ id?: string; slug?: string; m?: string }>();
  if (params.slug) {
    const meters = params.m ? Number(params.m) : null;
    return <LiveVenue slug={params.slug} meters={Number.isFinite(meters) ? meters : null} />;
  }
  const place = PLACES.find((p) => p.id === params.id) ?? PLACES[0];
  return <VenueView model={sampleModel(place)} live={null} />;
}
