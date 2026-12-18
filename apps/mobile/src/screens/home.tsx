import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";

import {
  BY_DISTANCE,
  DAYS,
  FEE,
  SPORTS,
  V,
  VENUE_IDS,
  clock,
  costOf,
  factsOf,
  inr,
  slotsFor,
  unitOf,
  type SportId,
  type VenueId,
} from "@/data";
import { photo, SPORT_IMG } from "@/data/images";
import { PAY_LABEL, useStore } from "@/state/store";
import { useTheme } from "@/theme";
import {
  Btn,
  Chip,
  Glass,
  Icon,
  IconTile,
  Photo,
  Press,
  RoundBtn,
  Screen,
  T,
  useBottom,
  useTop,
} from "@/ui";
import { TabBar } from "@/ui/tabbar";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function openSlot(id: VenueId, day: number, at: number) {
  router.push({ pathname: "/book", params: { id, day: String(day), at: String(at) } });
}

function FreeCard({ id, day }: { id: VenueId; day: number }) {
  const { saved, set } = useStore();
  const v = V[id];
  const on = saved.includes(id);
  return (
    <Press
      onPress={() => router.push({ pathname: "/venue", params: { id } })}
      label={v.name}
      style={{
        width: 300,
        height: 340,
        borderRadius: 24,
        overflow: "hidden",
        backgroundColor: "#14181C",
      }}
    >
      <Photo source={photo(id)} style={{ position: "absolute", width: 300, height: 340 }} />
      <LinearGradient
        colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.15)", "rgba(0,0,0,0.78)"]}
        locations={[0.35, 0.55, 1]}
        style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
      />
      <View
        style={{
          position: "absolute",
          left: 14,
          top: 14,
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          height: 32,
          paddingHorizontal: 10,
          borderRadius: 16,
          backgroundColor: "rgba(20,22,26,0.55)",
        }}
      >
        <Icon name="star" size={12} c="#FFFFFF" />
        <T s={13} lh={17} w={600} c="#FFFFFF">
          {v.rating} · {v.km} km
        </T>
      </View>
      <Press
        onPress={() =>
          set((s) => ({ saved: on ? s.saved.filter((x) => x !== id) : [...s.saved, id] }))
        }
        label={on ? "Remove from saved" : "Save venue"}
        style={{
          position: "absolute",
          right: 14,
          top: 12,
          width: 38,
          height: 38,
          borderRadius: 19,
          backgroundColor: "rgba(20,22,26,0.45)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={on ? "heart" : "heart-outline"} size={20} c="#FFFFFF" />
      </Press>
      <View style={{ position: "absolute", left: 16, right: 16, bottom: 16 }}>
        <T s={24} lh={30} w={700} c="#FFFFFF">
          {v.name}
        </T>
        <T s={14} lh={19} c="rgba(255,255,255,0.86)">
          {v.label.split(",")[0]} · from {inr(v.base)}/hr
        </T>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
          {slotsFor(id, day).map((s) => (
            <Press
              key={s.at}
              onPress={() => openSlot(id, day, s.at)}
              label={`${s.time}, ${inr(s.cost)}`}
              style={{
                flex: 1,
                height: 52,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.28)",
                backgroundColor: "rgba(20,22,26,0.42)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <T s={15} lh={19} w={700} c="#FFFFFF">
                {s.time}
              </T>
              <T s={12} lh={16} c="rgba(255,255,255,0.78)">
                {inr(s.cost)}
              </T>
            </Press>
          ))}
        </View>
      </View>
    </Press>
  );
}

export function VenueRow({ id, onPress }: { id: VenueId; onPress?: () => void }) {
  const v = V[id];
  return (
    <Press
      onPress={onPress ?? (() => router.push({ pathname: "/venue", params: { id } }))}
      label={v.name}
      style={{ flexDirection: "row", gap: 14, paddingHorizontal: 16, paddingVertical: 10 }}
    >
      <Photo source={photo(id)} radius={14} style={{ width: 92, height: 92 }} />
      <View style={{ flex: 1, justifyContent: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <T s={17} lh={22} w={700} style={{ flex: 1 }}>
            {v.name}
          </T>
          <Icon name="star" size={12} c="ink" />
          <T s={14} lh={18} w={600} style={{ marginLeft: 3 }}>
            {v.rating}
          </T>
        </View>
        <T s={14} lh={19} c="sub" lines={1}>
          {v.label} · {v.area} · {v.km} km
        </T>
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 4 }}>
          <T s={15} lh={20} w={700}>
            {inr(v.base)}
          </T>
          <T s={14} lh={20} c="sub">
            /hr
          </T>
          <T s={14} lh={20} c="sub2">
            {"  ·  "}
          </T>
          <T s={14} lh={20} w={600} c="green">
            Open till {v.openTill}
          </T>
        </View>
      </View>
    </Press>
  );
}

export function Home() {
  const t = useTheme();
  const top = useTop();
  const { name, area, unread, booking, sports } = useStore();
  const [sport, setSport] = useState<SportId | null>(null);
  const [day, setDay] = useState(0);
  const first = name.split(" ")[0] || "Kabir";
  const ordered = useMemo(() => {
    const pref = SPORTS.map((s) => s.id).sort(
      (a, b) => Number(sports.includes(b)) - Number(sports.includes(a)),
    );
    return pref;
  }, [sports]);
  const list = VENUE_IDS.filter((id) => !sport || V[id].sports.includes(sport));
  const f = factsOf(booking);
  return (
    <Screen bg="bgp">
      <ScrollView
        contentContainerStyle={{ paddingTop: top, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{ paddingHorizontal: 16, flexDirection: "row", alignItems: "center", height: 44 }}
        >
          <Press
            onPress={() => router.push("/place")}
            label="Change area"
            style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8 }}
          >
            <Icon name="navigate" size={16} c="redt" />
            <T s={17} lh={22} w={700}>
              {area}, Gurugram
            </T>
            <Icon name="chevron-down" size={14} c="sub" />
          </Press>
          <Press
            onPress={() => router.push("/alerts")}
            label="Notifications"
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: t.c.fill,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="notifications-outline" size={21} c="ink" />
            {unread.length ? (
              <View
                style={{
                  position: "absolute",
                  right: 11,
                  top: 10,
                  width: 9,
                  height: 9,
                  borderRadius: 5,
                  backgroundColor: t.c.red,
                  borderWidth: 1.5,
                  borderColor: t.c.bgp,
                }}
              />
            ) : null}
          </Press>
        </View>
        <View style={{ paddingHorizontal: 16, marginTop: 14 }}>
          <T s={28} lh={34} w={700}>
            {greeting()}, {first}
          </T>
          <T s={15} lh={20} c="sub" style={{ marginTop: 2 }}>
            6 turfs near you still have slots today
          </T>
        </View>
        <Press
          onPress={() => router.push("/booking")}
          label="Your next game"
          style={[
            {
              marginHorizontal: 16,
              marginTop: 16,
              padding: 12,
              borderRadius: 18,
              backgroundColor: t.c.surface,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
            },
            t.card,
          ]}
        >
          <Photo source={photo(booking.id)} radius={10} style={{ width: 58, height: 58 }} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.c.redt }} />
              <T s={13} lh={17} w={600} c="redt">
                Your next game · in 4 h 30 min
              </T>
            </View>
            <T s={17} lh={22} w={700}>
              {f.name}, {f.unit}
            </T>
            <T s={14} lh={19} c="sub">
              Today, 7 – 8 PM · Gate code {f.code}
            </T>
          </View>
          <Icon name="chevron-forward" size={15} c="sub2" />
        </Press>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 22, marginTop: 22 }}
        >
          {ordered.map((id) => {
            const on = sport === id;
            return (
              <Press
                key={id}
                onPress={() => setSport(on ? null : id)}
                label={SPORTS.find((s) => s.id === id)?.name}
                style={{ alignItems: "center", gap: 8 }}
              >
                <View
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 27,
                    backgroundColor: on ? t.c.redtint : t.c.fill,
                    borderWidth: on ? 1.5 : 0,
                    borderColor: t.c.red,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Photo
                    source={SPORT_IMG[id]}
                    style={{ width: 38, height: 38 }}
                    contentFit="contain"
                  />
                </View>
                <T s={13} lh={17} w={500}>
                  {SPORTS.find((s) => s.id === id)?.name}
                </T>
              </Press>
            );
          })}
        </ScrollView>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8, marginTop: 16 }}
        >
          {DAYS.map((d, i) => (
            <Chip key={d} label={d} on={i === day} onPress={() => setDay(i)} h={38} />
          ))}
        </ScrollView>
        <View
          style={{
            paddingHorizontal: 16,
            marginTop: 28,
            marginBottom: 12,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <T s={21} lh={27} w={700} style={{ flex: 1 }}>
            {day === 0
              ? "Free tonight"
              : `Free ${DAYS[day] === "Tomorrow" ? "tomorrow" : "on " + DAYS[day]}`}
          </T>
          <Press
            onPress={() => router.replace("/nearby")}
            label="See map"
            style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
          >
            <T s={15} lh={20} w={600} c="sub">
              See map
            </T>
            <Icon name="chevron-forward" size={13} c="sub" />
          </Press>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={312}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        >
          {list.map((id) => (
            <FreeCard key={id} id={id} day={day} />
          ))}
        </ScrollView>
        <T
          s={21}
          lh={27}
          w={700}
          style={{ paddingHorizontal: 16, marginTop: 32, marginBottom: 12 }}
        >
          Book again
        </T>
        <View
          style={[
            {
              marginHorizontal: 16,
              padding: 12,
              borderRadius: 18,
              backgroundColor: t.c.surface,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
            },
            t.card,
          ]}
        >
          <Photo source={photo("kbt")} radius={10} style={{ width: 64, height: 64 }} />
          <View style={{ flex: 1 }}>
            <T s={16} lh={21} w={700}>
              Kickback Turf
            </T>
            <T s={14} lh={19} c="sub">
              Sat 12 Dec, 7:00 PM
            </T>
            <T s={14} lh={19} c="sub">
              Your usual slot · ₹1,750
            </T>
          </View>
          <Btn
            label="Book"
            small
            onPress={() => openSlot("kbt", 5, 1140)}
            style={{ paddingHorizontal: 22 }}
          />
        </View>
        <Press
          onPress={() => router.push("/offers")}
          label="Offers"
          style={[
            {
              marginHorizontal: 16,
              marginTop: 12,
              padding: 14,
              borderRadius: 18,
              backgroundColor: t.c.surface,
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
            },
            t.card,
          ]}
        >
          <IconTile name="pricetag" size={44} c={t.c.redt} bg={t.c.redtint} />
          <View style={{ flex: 1 }}>
            <T s={16} lh={21} w={700}>
              20% off your next game
            </T>
            <T s={14} lh={19} c="sub">
              Code TURF20 · until 31 Dec
            </T>
          </View>
          <Icon name="chevron-forward" size={15} c="sub2" />
        </Press>
        <T s={21} lh={27} w={700} style={{ paddingHorizontal: 16, marginTop: 32, marginBottom: 4 }}>
          All venues nearby
        </T>
        {BY_DISTANCE.map((id) => (
          <VenueRow key={id} id={id} />
        ))}
      </ScrollView>
      <TabBar at="home" />
    </Screen>
  );
}

export function BookSheet() {
  const t = useTheme();
  const bottom = useBottom();
  const params = useLocalSearchParams<{ id?: string; day?: string; at?: string }>();
  const { pay, set } = useStore();
  const id = (params.id as VenueId) || "bfa";
  const day = Number(params.day ?? 0);
  const at = Number(params.at ?? 1140);
  const pick = { day, at, dur: 60, court: unitOf(id) };
  const cost = costOf(id, pick);
  const total = cost + FEE;
  const book = () => {
    set({ draft: { id, pick }, cut: 0 });
    router.replace(pay === "apple" ? "/booked" : "/pending");
  };
  return (
    <View style={{ flex: 1 }}>
      <View pointerEvents="none" style={{ flex: 1 }}>
        <Home />
      </View>
      <Press
        onPress={() => router.back()}
        label="Close"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          backgroundColor: t.c.scrim,
        }}
      />
      <View
        style={[
          {
            position: "absolute",
            left: 8,
            right: 8,
            bottom: 8,
            borderRadius: 32,
            backgroundColor: t.c.surface,
            paddingHorizontal: 18,
            paddingTop: 10,
            paddingBottom: bottom,
          },
          t.lift,
        ]}
      >
        <View
          style={{
            alignSelf: "center",
            width: 36,
            height: 5,
            borderRadius: 3,
            backgroundColor: t.c.line2,
          }}
        />
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 12 }}>
          <T s={17} lh={22} w={700} style={{ flex: 1 }}>
            Confirm booking
          </T>
          <RoundBtn icon="close" size={36} label="Close" />
        </View>
        <View style={{ flexDirection: "row", gap: 14, marginTop: 18, alignItems: "center" }}>
          <Photo source={photo(id)} radius={12} style={{ width: 64, height: 64 }} />
          <View style={{ flex: 1 }}>
            <T s={19} lh={24} w={700}>
              {DAYS[day]}, {clock(at, false)} – {clock(at + 60, true)}
            </T>
            <T s={15} lh={20} w={600}>
              {V[id].name}
            </T>
            <T s={14} lh={19} c="sub">
              {V[id].unit}, {V[id].area}
            </T>
          </View>
        </View>
        <View
          style={{
            marginTop: 16,
            padding: 14,
            borderRadius: 18,
            backgroundColor: t.c.fill,
            borderWidth: 1,
            borderColor: t.c.line,
            gap: 6,
          }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <T s={15} lh={22} c="sub">
              1 hour
            </T>
            <T s={15} lh={22} c="sub">
              {inr(cost)}
            </T>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <T s={15} lh={22} c="sub">
              Booking fee
            </T>
            <T s={15} lh={22} c="sub">
              {inr(FEE)}
            </T>
          </View>
          <View style={{ height: 1, backgroundColor: t.c.line, marginVertical: 6 }} />
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <T s={17} lh={24} w={700}>
              Total
            </T>
            <T s={17} lh={24} w={700}>
              {inr(total)}
            </T>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14 }}>
          <IconTile name="card-outline" size={42} />
          <View style={{ flex: 1 }}>
            <T s={13} lh={17} c="sub">
              Pay with
            </T>
            <T s={16} lh={21} w={700}>
              {PAY_LABEL[pay]}
            </T>
          </View>
          <Btn label="Change" kind="soft" small onPress={() => router.push("/payment")} />
        </View>
        <Btn label={`Book for ${inr(total)}`} onPress={book} style={{ marginTop: 16 }} />
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            marginTop: 10,
          }}
        >
          <Icon name="shield-checkmark" size={14} c="green" />
          <T s={14} lh={19} w={500} c="green">
            Free cancellation up to 4 hours before
          </T>
        </View>
      </View>
    </View>
  );
}

export function GlassChip({
  label,
  on,
  onPress,
}: {
  label: string;
  on?: boolean;
  onPress?: () => void;
}) {
  const t = useTheme();
  if (on)
    return (
      <Press
        onPress={onPress}
        label={label}
        style={{
          height: 38,
          paddingHorizontal: 16,
          borderRadius: 19,
          backgroundColor: t.c.ink,
          justifyContent: "center",
        }}
      >
        <T s={15} lh={20} w={600} c={t.c.onink}>
          {label}
        </T>
      </Press>
    );
  return (
    <Press onPress={onPress} label={label}>
      <Glass radius={19} style={{ height: 38, paddingHorizontal: 16, justifyContent: "center" }}>
        <T s={15} lh={20} w={600}>
          {label}
        </T>
      </Glass>
    </Press>
  );
}
