import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { Linking, ScrollView, Share, View, useWindowDimensions } from "react-native";

import { V, inr, slotsFor, type VenueId } from "@/data";
import { MAP, PHOTOS } from "@/data/images";
import { useStore } from "@/state/store";
import { useTheme } from "@/theme";
import {
  Btn,
  Card,
  Chip,
  FloatBar,
  H2,
  Header,
  Icon,
  IconTile,
  Photo,
  Press,
  RoundBtn,
  Screen,
  Stars,
  T,
  Avatar,
  Divider,
  useTop,
  type IconName,
} from "@/ui";

import { openSlot } from "./home";

const FAC_ICON: Record<string, IconName> = {
  Floodlights: "bulb-outline",
  Parking: "car-outline",
  "Bats and balls": "baseball-outline",
  "Balls and bibs": "football-outline",
  Washrooms: "water-outline",
  "Changing room": "shirt-outline",
  "Drinking water": "water-outline",
  "First aid": "medkit-outline",
  Cafe: "cafe-outline",
  Seating: "people-outline",
  "Air cooled": "snow-outline",
  "Rackets to rent": "tennisball-outline",
  Lockers: "lock-closed-outline",
  Showers: "rainy-outline",
};

export function MapCrop({
  height = 156,
  label = "Sector 43",
}: {
  height?: number;
  label?: string;
}) {
  const t = useTheme();
  return (
    <View style={{ height, borderRadius: 18, overflow: "hidden", backgroundColor: t.c.mapbg }}>
      <Photo
        source={t.name === "dark" ? MAP.dark : MAP.light}
        style={{ position: "absolute", left: -150, top: -300, width: 780, height: 1688 }}
      />
      <View
        style={{
          position: "absolute",
          left: "42%",
          top: height / 2 - 12,
          width: 24,
          height: 24,
          borderRadius: 12,
          backgroundColor: "#B5122B",
          borderWidth: 3,
          borderColor: "#FFFFFF",
        }}
      />
      <T s={14} lh={18} w={700} c="ink2" style={{ position: "absolute", right: 28, top: 8 }}>
        {label}
      </T>
    </View>
  );
}

export function Venue({ scrolled }: { scrolled?: boolean }) {
  const t = useTheme();
  const top = useTop();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = (params.id as VenueId) || "bfa";
  const v = V[id];
  const { saved, set } = useStore();
  const on = saved.includes(id);
  const [page, setPage] = useState(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const free = slotsFor(id, 0);
  return (
    <Screen bg="bgp">
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        onLayout={() =>
          scrolled ? scroll.current?.scrollTo({ y: 560, animated: false }) : undefined
        }
      >
        <View style={{ height: 380 }}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          >
            {PHOTOS[id].map((src, i) => (
              <Photo key={i} source={src} style={{ width, height: 380 }} />
            ))}
          </ScrollView>
          <View
            style={{
              position: "absolute",
              right: 16,
              bottom: 40,
              height: 26,
              paddingHorizontal: 10,
              borderRadius: 13,
              backgroundColor: "rgba(20,22,26,0.6)",
              justifyContent: "center",
            }}
          >
            <T s={13} lh={17} w={600} c="#FFFFFF">
              {page + 1} / {PHOTOS[id].length}
            </T>
          </View>
        </View>
        <View
          style={{
            marginTop: -24,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            backgroundColor: t.c.bgp,
            paddingHorizontal: 16,
            paddingTop: 22,
          }}
        >
          <T s={30} lh={36} w={700}>
            {v.name}
          </T>
          <T s={15} lh={20} c="sub">
            {v.label.split(",")[0]} · {v.area}
          </T>
          <View
            style={{
              marginTop: 18,
              flexDirection: "row",
              borderRadius: 18,
              borderWidth: 1,
              borderColor: t.c.line,
              backgroundColor: t.c.surface2,
              paddingVertical: 12,
            }}
          >
            <Press
              onPress={() => router.push({ pathname: "/reviews", params: { id } })}
              label="Read reviews"
              style={{ flex: 1, alignItems: "center" }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Icon name="star" size={15} c="ink" />
                <T s={17} lh={22} w={700}>
                  {v.rating}
                </T>
              </View>
              <T s={13} lh={17} w={500} c="sub">
                {v.ratings} ratings
              </T>
            </Press>
            <View style={{ width: 1, backgroundColor: t.c.line }} />
            <View style={{ flex: 1, alignItems: "center" }}>
              <T s={17} lh={22} w={700}>
                {v.km} km
              </T>
              <T s={13} lh={17} w={500} c="sub">
                from you
              </T>
            </View>
            <View style={{ width: 1, backgroundColor: t.c.line }} />
            <View style={{ flex: 1, alignItems: "center" }}>
              <T s={17} lh={22} w={700}>
                {v.openTill === "midnight" ? "12 AM" : v.openTill}
              </T>
              <T s={13} lh={17} w={500} c="sub">
                open till
              </T>
            </View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14 }}>
            <Icon name="navigate-outline" size={14} c="sub" />
            <T s={14} lh={19} c="sub">
              {v.address}
            </T>
          </View>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
            <Btn
              label="Directions"
              icon="navigate"
              kind="soft"
              style={{ flex: 1 }}
              h={46}
              onPress={() =>
                Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(v.address)}`)
              }
            />
            <Btn
              label="Call"
              icon="call"
              kind="soft"
              style={{ flex: 1 }}
              h={46}
              onPress={() => Linking.openURL("tel:+919876543210")}
            />
          </View>
          <T s={20} lh={26} w={700} style={{ marginTop: 28, marginBottom: 12 }}>
            Free today
          </T>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {free.map((s) => (
              <Press
                key={s.at}
                onPress={() => openSlot(id, 0, s.at)}
                label={s.time}
                style={{
                  flex: 1,
                  height: 54,
                  borderRadius: 14,
                  backgroundColor: t.c.fill,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <T s={15} lh={19} w={700}>
                  {s.time}
                </T>
                <T s={13} lh={17} c="sub">
                  {inr(s.cost)}
                </T>
              </Press>
            ))}
          </View>
          <T s={20} lh={26} w={700} style={{ marginTop: 28, marginBottom: 6 }}>
            {v.section}
          </T>
          {v.courts.map((c, i) => (
            <View
              key={c.n}
              style={{
                flexDirection: "row",
                paddingVertical: 12,
                borderBottomWidth: i < v.courts.length - 1 ? 1 : 0,
                borderBottomColor: t.c.line,
              }}
            >
              <View style={{ flex: 1 }}>
                <T s={16} lh={21} w={700}>
                  {c.n}
                </T>
                <T s={14} lh={19} c="sub">
                  {c.d}
                </T>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <T s={16} lh={21} w={700}>
                  {inr(v.base + c.x)}
                </T>
                <T s={13} lh={17} c="sub">
                  an hour
                </T>
              </View>
            </View>
          ))}
          <Press
            onPress={() => router.push({ pathname: "/venue-rules", params: { id } })}
            label="Rules and cancellation"
            style={{
              marginTop: 24,
              minHeight: 64,
              paddingHorizontal: 16,
              borderRadius: 18,
              borderWidth: 1,
              borderColor: t.c.line,
              backgroundColor: t.c.surface,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <View style={{ flex: 1 }}>
              <T s={16} lh={22} w={600}>
                Rules and cancellation
              </T>
              <T s={14} lh={19} c="sub">
                Free cancellation up to 4 hours before
              </T>
            </View>
            <Icon name="chevron-forward" size={15} c="sub2" />
          </Press>
          <T s={20} lh={26} w={700} style={{ marginTop: 28, marginBottom: 12 }}>
            Facilities
          </T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 10 }}>
            {v.facilities.map((f) => (
              <View
                key={f}
                style={{ width: "50%", flexDirection: "row", alignItems: "center", gap: 12 }}
              >
                <IconTile name={FAC_ICON[f] ?? "checkmark-outline"} size={40} r={12} />
                <T s={15} lh={20}>
                  {f}
                </T>
              </View>
            ))}
          </View>
          <T s={20} lh={26} w={700} style={{ marginTop: 28, marginBottom: 12 }}>
            Photos
          </T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {PHOTOS[id].map((src, i) => (
              <Photo key={i} source={src} radius={14} style={{ width: "48.5%", height: 136 }} />
            ))}
          </View>
          <T s={20} lh={26} w={700} style={{ marginTop: 28, marginBottom: 12 }}>
            Where it is
          </T>
          <MapCrop label={v.area} />
          <T s={14} lh={19} c="sub" style={{ marginTop: 10 }}>
            {v.address}
          </T>
          <T s={20} lh={26} w={700} style={{ marginTop: 28, marginBottom: 6 }}>
            Before you play
          </T>
          {[
            {
              icon: "close-circle-outline" as IconName,
              title: "Cancelling",
              text: "Free up to 4 hours before you play. After that the slot isn’t refunded.",
            },
            {
              icon: "calendar-outline" as IconName,
              title: "Moving your slot",
              text: "Free up to 2 hours before you play, if another time is open.",
            },
            {
              icon: "footsteps-outline" as IconName,
              title: "Shoes",
              text: "Flat soles or turf shoes. Metal studs damage the surface.",
            },
          ].map((r) => (
            <View key={r.title} style={{ flexDirection: "row", gap: 14, paddingVertical: 10 }}>
              <Icon name={r.icon} size={22} c="ink" />
              <View style={{ flex: 1 }}>
                <T s={16} lh={21} w={600}>
                  {r.title}
                </T>
                <T s={14} lh={20} c="sub">
                  {r.text}
                </T>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
      <View
        style={{ position: "absolute", left: 16, right: 16, top, flexDirection: "row", gap: 10 }}
      >
        <RoundBtn glass />
        <View style={{ flex: 1 }} />
        <RoundBtn
          glass
          icon={on ? "heart" : "heart-outline"}
          label={on ? "Remove from saved" : "Save venue"}
          onPress={() =>
            set((s) => ({ saved: on ? s.saved.filter((x) => x !== id) : [...s.saved, id] }))
          }
        />
        <RoundBtn
          glass
          icon="share-outline"
          label="Share venue"
          onPress={() =>
            Share.share({ message: `${v.name} on Yoorker: https://yoorker.com/${id}` })
          }
        />
      </View>
      <FloatBar
        title={`From ${inr(v.base)}`}
        sub="an hour"
        label="See all times"
        onPress={() => router.push({ pathname: "/slots", params: { id } })}
      />
    </Screen>
  );
}

function Rule({ title, text, first }: { title: string; text: string; first?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderTopColor: c.line }}>
      <T s={16} lh={22} w={600}>
        {title}
      </T>
      <T s={15} lh={21} c="sub">
        {text}
      </T>
    </View>
  );
}

export function VenueRules() {
  const t = useTheme();
  const params = useLocalSearchParams<{ id?: string }>();
  const v = V[(params.id as VenueId) || "bfa"];
  return (
    <Screen>
      <Header title="Rules and cancellation" sub={v.name} />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 40 }}>
        <Card>
          <H2>If you cancel</H2>
          <View style={{ flexDirection: "row", gap: 4, marginTop: 16 }}>
            <View
              style={{
                flex: 3,
                height: 10,
                borderTopLeftRadius: 5,
                borderBottomLeftRadius: 5,
                backgroundColor: t.c.green,
              }}
            />
            <View
              style={{
                flex: 1,
                height: 10,
                borderTopRightRadius: 5,
                borderBottomRightRadius: 5,
                backgroundColor: t.c.red,
              }}
            />
          </View>
          <View style={{ flexDirection: "row", marginTop: 6 }}>
            <T s={13} lh={17} w={500} c="sub" style={{ flex: 1 }}>
              You book
            </T>
            <T s={13} lh={17} w={500} c="sub" style={{ marginRight: 34 }}>
              4 h before
            </T>
            <T s={13} lh={17} w={500} c="sub">
              Game
            </T>
          </View>
          <View style={{ marginTop: 10 }}>
            <Rule
              first
              title="More than 4 hours before"
              text="Everything back except the ₹20 booking fee, in 3 to 5 working days."
            />
            <Rule
              title="Under 4 hours before"
              text="No refund. The venue has kept the slot for you."
            />
          </View>
        </Card>
        <Card>
          <H2>Changing the time</H2>
          <T s={15} lh={21} c="sub" style={{ marginTop: 6 }}>
            Free up to 2 hours before you play, to any open time at this venue. Open the booking and
            choose Move to another time.
          </T>
        </Card>
        <Card>
          <H2>If the venue cancels</H2>
          <T s={15} lh={21} c="sub" style={{ marginTop: 6 }}>
            Rain, repairs or a double booking: you get all of it back, booking fee included, and we
            show you other free times nearby.
          </T>
        </Card>
        <Card>
          <H2>At the venue</H2>
          <View style={{ marginTop: 6 }}>
            <Rule
              first
              title="Gate opens 10 minutes before"
              text="Show the QR or read out your 4-letter code."
            />
            <Rule title="Shoes" text="Flat soles or turf shoes. No metal studs." />
            <Rule title="Bring" text="Your own bat. Balls and stumps are at the counter." />
            <Rule title="No smoking or alcohol" text="Anywhere on the grounds." />
          </View>
        </Card>
        <Card>
          <H2>No-shows</H2>
          <T s={15} lh={21} c="sub" style={{ marginTop: 6 }}>
            If nobody checks in, the venue marks the game as a no-show and it isn’t refunded.
          </T>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const REVIEWS = [
  {
    name: "Arjun Mehta",
    ini: "AM",
    tint: "#3E63DD",
    meta: "Box cricket · Sat 5 Dec",
    n: 5,
    text: "Net 2 bounce is true and the lights are bright enough for night games. Gate code worked first time.",
    tags: ["Good surface", "Bright lights"],
  },
  {
    name: "Priya Nair",
    ini: "PN",
    tint: "#11774A",
    meta: "Box cricket · Thu 3 Dec",
    n: 4,
    text: "Started on time and the staff helped with a spare ball. Parking fills up after 8.",
    tags: ["Started on time", "Friendly staff"],
  },
  {
    name: "Rohan Gupta",
    ini: "RG",
    tint: "#8F5600",
    meta: "Box cricket · Sun 29 Nov",
    n: 3,
    text: "",
    tags: ["Hard to park"],
  },
  {
    name: "Sameer Khan",
    ini: "SK",
    tint: "#5B5BD6",
    meta: "Box cricket · Sat 28 Nov",
    n: 5,
    text: "Bowling machine on Net 3 is worth the extra. Booked again for next week.",
    tags: ["Good surface"],
  },
];

export function Reviews() {
  const t = useTheme();
  const params = useLocalSearchParams<{ id?: string }>();
  const v = V[(params.id as VenueId) || "bfa"];
  const [f, setF] = useState(0);
  const filters = ["All", "5 stars", "With comments", "Lowest first"];
  let list = REVIEWS.filter((r) => (f === 1 ? r.n === 5 : f === 2 ? !!r.text : true));
  if (f === 3) list = [...list].sort((a, b) => a.n - b.n);
  return (
    <Screen>
      <Header title="Reviews" sub={v.name} />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 40 }}>
        <Card style={{ flexDirection: "row", gap: 18, alignItems: "center" }}>
          <View style={{ alignItems: "center" }}>
            <T s={48} lh={54} w={700}>
              {v.rating}
            </T>
            <Stars n={v.rating} size={14} />
            <T s={13} lh={17} w={500} c="sub" style={{ marginTop: 4 }}>
              {v.ratings} ratings
            </T>
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            {[78, 15, 4, 2, 1].map((pc, i) => (
              <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <T s={13} lh={17} w={600} c="sub" style={{ width: 10 }}>
                  {5 - i}
                </T>
                <View
                  style={{
                    flex: 1,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: t.c.fill2,
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      width: `${pc}%`,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: t.c.ink,
                    }}
                  />
                </View>
              </View>
            ))}
          </View>
        </Card>
        <Card>
          <H2>What players say</H2>
          <View style={{ gap: 10, marginTop: 10 }}>
            {[
              ["Good surface", 92],
              ["Bright lights", 88],
              ["Started on time", 81],
              ["Friendly staff", 76],
              ["Easy parking", 54],
            ].map(([label, pc]) => (
              <View key={label as string} style={{ gap: 5 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <T s={15} lh={20} w={500}>
                    {label as string}
                  </T>
                  <T s={15} lh={20} w={600} c="sub">
                    {pc}%
                  </T>
                </View>
                <View
                  style={{
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: t.c.fill2,
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      width: `${pc as number}%`,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: t.c.green,
                    }}
                  />
                </View>
              </View>
            ))}
          </View>
        </Card>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            gap: 8,
            paddingBottom: 12,
            paddingTop: 2,
          }}
        >
          {filters.map((l, i) => (
            <Chip key={l} label={l} on={f === i} onPress={() => setF(i)} />
          ))}
        </ScrollView>
        {list.map((r) => (
          <Card key={r.name} style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Avatar text={r.ini} size={36} bg={r.tint} />
              <View style={{ flex: 1 }}>
                <T s={15} lh={20} w={700}>
                  {r.name}
                </T>
                <T s={13} lh={17} c="sub">
                  {r.meta}
                </T>
              </View>
              <Stars n={r.n} size={13} />
            </View>
            {r.text ? (
              <T s={15} lh={21} c="ink2">
                {r.text}
              </T>
            ) : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {r.tags.map((g) => (
                <View
                  key={g}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: t.c.fill,
                  }}
                >
                  <T s={13} lh={17} w={500} c="ink2">
                    {g}
                  </T>
                </View>
              ))}
            </View>
          </Card>
        ))}
        <Divider style={{ marginHorizontal: 16, opacity: 0 }} />
      </ScrollView>
    </Screen>
  );
}
