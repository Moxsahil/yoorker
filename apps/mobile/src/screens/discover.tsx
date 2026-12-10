import { router } from "expo-router";
import { useMemo, useState } from "react";
import { PanResponder, ScrollView, TextInput, View } from "react-native";

import { AREAS, SPORTS, V, VENUE_IDS, inr, slotsFor, type SportId, type VenueId } from "@/data";
import { photo, SPORT_IMG } from "@/data/images";
import { useStore } from "@/state/store";
import { family, useTheme } from "@/theme";
import {
  Btn,
  Card,
  Chip,
  Footer,
  Glass,
  H2,
  Header,
  Icon,
  Photo,
  Press,
  Screen,
  T,
  goBack,
  useBottom,
  useTop,
  type IconName,
} from "@/ui";
import { TabBar } from "@/ui/tabbar";

import { GlassChip, openSlot, VenueRow } from "./home";
import { MapPins } from "./onboarding";

export function Nearby({ locationOff }: { locationOff?: boolean }) {
  const t = useTheme();
  const top = useTop();
  const bottom = useBottom();
  const { area } = useStore();
  const [sel, setSel] = useState<VenueId>("bfa");
  const [sport, setSport] = useState<SportId | null>(null);
  const v = V[sel];
  return (
    <Screen bg="bgp">
      <MapPins
        dark={t.name === "dark"}
        selected={locationOff ? undefined : sel}
        onPick={(id) => setSel(id as VenueId)}
        dot={!locationOff}
        height={2000}
      />
      <View style={{ paddingTop: top, paddingHorizontal: 16, flexDirection: "row", gap: 8 }}>
        <Press onPress={() => router.push("/place")} label="Change area" style={{ flex: 1 }}>
          <Glass
            radius={26}
            style={{ height: 52, justifyContent: "center", paddingHorizontal: 18 }}
          >
            <T s={16} lh={20} w={700}>
              {area}, Gurugram
            </T>
            <T s={13} lh={17} c="sub">
              Today, within 5 km
            </T>
          </Glass>
        </Press>
        <Press onPress={() => router.push("/filters")} label="Filters">
          <Glass
            radius={26}
            style={{ width: 52, height: 52, alignItems: "center", justifyContent: "center" }}
          >
            <Icon name="options-outline" size={22} c="ink" />
          </Glass>
        </Press>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, marginTop: 12 }}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 4 }}
      >
        <GlassChip label="All" on={!sport} onPress={() => setSport(null)} />
        {SPORTS.map((s) => (
          <GlassChip key={s.id} label={s.name} on={sport === s.id} onPress={() => setSport(s.id)} />
        ))}
      </ScrollView>
      <View style={{ flex: 1 }} />
      {locationOff ? (
        <View
          style={[
            {
              marginHorizontal: 12,
              marginBottom: bottom + 82,
              borderRadius: 24,
              backgroundColor: t.c.surface,
              padding: 16,
            },
            t.lift,
          ]}
        >
          <Icon name="navigate-circle-outline" size={28} c="ink" />
          <T s={19} lh={25} w={700} style={{ marginTop: 10 }}>
            Location is off
          </T>
          <T s={15} lh={21} c="sub" style={{ marginTop: 2 }}>
            Turn it on to see how far each turf is, or pick an area yourself.
          </T>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
            <Btn
              label="Choose area"
              kind="soft"
              style={{ flex: 1 }}
              onPress={() => router.push("/place")}
            />
            <Btn
              label="Turn on"
              style={{ flex: 1 }}
              h={50}
              onPress={() => router.replace("/nearby")}
            />
          </View>
        </View>
      ) : (
        <Press
          onPress={() => router.push({ pathname: "/venue", params: { id: sel } })}
          label={v.name}
          style={[
            {
              marginHorizontal: 12,
              marginBottom: bottom + 82,
              borderRadius: 24,
              backgroundColor: t.c.surface,
              padding: 12,
            },
            t.lift,
          ]}
        >
          <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
            <Photo source={photo(sel)} radius={12} style={{ width: 104, height: 88 }} />
            <View style={{ flex: 1 }}>
              <T s={19} lh={24} w={700}>
                {v.name}
              </T>
              <T s={15} lh={20} c="sub">
                {v.label}
              </T>
              <T s={15} lh={20} c="sub">
                {v.area} · {v.km} km
              </T>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                <Icon name="star" size={12} c="ink" />
                <T s={14} lh={19} w={600}>
                  {v.rating}
                </T>
                <T s={14} lh={19} c="sub">
                  ({v.ratings})
                </T>
              </View>
            </View>
            <Icon name="chevron-forward" size={15} c="sub2" />
          </View>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
            {slotsFor(sel, 0).map((s) => (
              <Press
                key={s.at}
                onPress={() => openSlot(sel, 0, s.at)}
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
        </Press>
      )}
      <TabBar at="nearby" />
    </Screen>
  );
}

const RECENT = [
  {
    icon: "navigate-outline" as IconName,
    title: "Use current location",
    sub: "Sector 43, Gurugram",
  },
  { icon: "time-outline" as IconName, title: "Sector 56, Gurugram", sub: "Football, Sat 5 Dec" },
  {
    icon: "time-outline" as IconName,
    title: "Indiranagar, Bengaluru",
    sub: "Badminton, Thu 26 Nov",
  },
];

const TILE: Record<SportId, string> = {
  cricket: "#2F6B3C",
  football: "#1F4D3D",
  badminton: "#1D6B6B",
  padel: "#2D64AE",
  pickleball: "#2C4A86",
  tennis: "#B4532C",
  basketball: "#474C55",
  tabletennis: "#8C5C2F",
};

export function Search() {
  const t = useTheme();
  const top = useTop();
  const bottom = useBottom();
  const [q, setQ] = useState("");
  const k = q.trim().toLowerCase();
  const venues = k
    ? VENUE_IDS.filter(
        (id) =>
          V[id].name.toLowerCase().includes(k) ||
          V[id].area.toLowerCase().includes(k) ||
          V[id].label.toLowerCase().includes(k),
      )
    : [];
  const areas = k
    ? AREAS.flatMap((g) => g.places.map((p) => ({ p, city: g.city }))).filter(
        (x) => x.p.toLowerCase().includes(k) || x.city.toLowerCase().includes(k),
      )
    : [];
  return (
    <Screen bg="bgp">
      <ScrollView
        contentContainerStyle={{ paddingTop: top + 8, paddingBottom: 130 }}
        keyboardShouldPersistTaps="handled"
      >
        <T s={34} lh={40} w={700} style={{ paddingHorizontal: 16, marginBottom: 12 }}>
          Search
        </T>
        {k ? (
          venues.length + areas.length === 0 ? (
            <T s={16} lh={22} c="sub" style={{ paddingHorizontal: 16 }}>
              No venues or areas match that. Try a sector, a city or a sport.
            </T>
          ) : (
            <>
              {venues.map((id) => (
                <VenueRow key={id} id={id} />
              ))}
              {areas.map((a) => (
                <Press
                  key={a.p}
                  onPress={() => router.replace("/nearby")}
                  label={a.p}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 14,
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                  }}
                >
                  <Icon name="location-outline" size={22} c="ink" />
                  <View>
                    <T s={16} lh={21} w={600}>
                      {a.p}
                    </T>
                    <T s={14} lh={18} c="sub">
                      {a.city}
                    </T>
                  </View>
                </Press>
              ))}
            </>
          )
        ) : (
          <>
            {RECENT.map((r) => (
              <Press
                key={r.title}
                onPress={() => router.replace("/nearby")}
                label={r.title}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 14,
                  paddingHorizontal: 16,
                  paddingVertical: 9,
                }}
              >
                <Icon name={r.icon} size={22} c="ink" />
                <View>
                  <T s={16} lh={21} w={600}>
                    {r.title}
                  </T>
                  <T s={14} lh={18} c="sub">
                    {r.sub}
                  </T>
                </View>
              </Press>
            ))}
            <H2
              style={{
                paddingHorizontal: 16,
                marginTop: 24,
                marginBottom: 12,
                fontSize: 20,
                lineHeight: 26,
              }}
            >
              Browse by sport
            </H2>
            <View
              style={{ paddingHorizontal: 16, flexDirection: "row", flexWrap: "wrap", gap: 10 }}
            >
              {SPORTS.map((s) => (
                <Press
                  key={s.id}
                  onPress={() => router.replace("/nearby")}
                  label={s.name}
                  style={{
                    width: "48.5%",
                    height: 96,
                    borderRadius: 16,
                    backgroundColor: TILE[s.id],
                    overflow: "hidden",
                    padding: 14,
                  }}
                >
                  <T s={16} lh={20} w={700} c="#FFFFFF">
                    {s.name}
                  </T>
                  <Photo
                    source={SPORT_IMG[s.id]}
                    contentFit="contain"
                    style={{ position: "absolute", right: -12, bottom: -14, width: 84, height: 84 }}
                  />
                </Press>
              ))}
            </View>
            <H2
              style={{
                paddingHorizontal: 16,
                marginTop: 28,
                marginBottom: 8,
                fontSize: 20,
                lineHeight: 26,
              }}
            >
              Playing somewhere else?
            </H2>
            {AREAS.slice(1).map((g) => (
              <Press
                key={g.city}
                onPress={() => router.push("/place")}
                label={g.city}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 14,
                  paddingHorizontal: 16,
                  paddingVertical: 9,
                }}
              >
                <Icon name="business-outline" size={22} c="ink" />
                <View>
                  <T s={16} lh={21} w={600}>
                    {g.city}
                  </T>
                  <T s={14} lh={18} c="sub">
                    {g.places.join(", ")}
                  </T>
                </View>
              </Press>
            ))}
          </>
        )}
      </ScrollView>
      <View
        style={{
          position: "absolute",
          left: 20,
          right: 20,
          bottom: bottom + 4,
          flexDirection: "row",
          gap: 8,
        }}
      >
        <Press onPress={() => router.replace("/home")} label="Home">
          <Glass
            radius={27}
            style={{ width: 54, height: 54, alignItems: "center", justifyContent: "center" }}
          >
            <Icon name="home" size={22} c="ink" />
          </Glass>
        </Press>
        <Glass
          radius={27}
          style={{
            flex: 1,
            height: 54,
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 18,
            gap: 10,
          }}
        >
          <Icon name="search" size={19} c="sub" />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Area, city or venue"
            placeholderTextColor={t.c.sub}
            autoCorrect={false}
            style={{
              flex: 1,
              fontFamily: family(500),
              fontSize: 17,
              color: t.c.ink,
              height: 54,
              position: "relative",
            }}
          />
          <Icon name="mic-outline" size={20} c="ink" />
        </Glass>
      </View>
    </Screen>
  );
}

function Slider({
  value,
  min,
  max,
  step,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  const t = useTheme();
  const [w, setW] = useState(300);
  const ratio = (value - min) / (max - min);
  const setFrom = (x: number) => {
    const r = Math.max(0, Math.min(1, x / w));
    onChange(Math.round((min + r * (max - min)) / step) * step);
  };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => setFrom(e.nativeEvent.locationX),
        onPanResponderMove: (e) => setFrom(e.nativeEvent.locationX),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [w],
  );
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ height: 36, justifyContent: "center" }}
      {...pan.panHandlers}
    >
      <View pointerEvents="none" style={{ height: 6, borderRadius: 3, backgroundColor: t.c.fill2 }}>
        <View
          style={{ width: `${ratio * 100}%`, height: 6, borderRadius: 3, backgroundColor: t.c.red }}
        />
      </View>
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: Math.max(0, ratio * w - 9),
          width: 18,
          height: 18,
          borderRadius: 9,
          backgroundColor: t.c.red,
          borderWidth: 2,
          borderColor: "#FFFFFF",
        }}
      />
    </View>
  );
}

const FAC = [
  "Floodlights",
  "Parking",
  "Washrooms",
  "Changing room",
  "Drinking water",
  "Showers",
  "Cafe",
  "Air cooled",
];

export function Filters() {
  const [price, setPrice] = useState(1600);
  const [dist, setDist] = useState(2);
  const [rate, setRate] = useState(0);
  const [kind, setKind] = useState(0);
  const [fac, setFac] = useState<string[]>(["Floodlights", "Parking"]);
  const kinds = ["Any", "Outdoor", "Indoor", "Rooftop"];
  const kms = [1.5, 2, 3, 5];
  const count = VENUE_IDS.filter((id) => {
    const v = V[id];
    return (
      v.base <= price &&
      v.km <= kms[dist] &&
      (rate === 0 || v.rating >= [0, 4.5, 4.7][rate]) &&
      (kind === 0 || v.kind === kinds[kind]) &&
      fac.every((f) => v.facilities.includes(f))
    );
  }).length;
  return (
    <Screen>
      <Header title="Filters" back="close" />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 30 }}>
        <Card>
          <H2>Price</H2>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10 }}>
            <T s={15} lh={20} c="sub">
              Up to
            </T>
            <T s={16} lh={21} w={700}>
              {inr(price)} an hour
            </T>
          </View>
          <Slider value={price} min={400} max={2000} step={100} onChange={setPrice} />
        </Card>
        <Card>
          <H2>Distance</H2>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
            {["Within 1.5 km", "2 km", "3 km", "5 km"].map((l, i) => (
              <Chip key={l} label={l} on={dist === i} onPress={() => setDist(i)} />
            ))}
          </View>
        </Card>
        <Card>
          <H2>Rating</H2>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
            {["Any", "4.5 and up", "4.7 and up"].map((l, i) => (
              <Chip key={l} label={l} on={rate === i} onPress={() => setRate(i)} />
            ))}
          </View>
        </Card>
        <Card>
          <H2>Kind of place</H2>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
            {kinds.map((l, i) => (
              <Chip key={l} label={l} on={kind === i} onPress={() => setKind(i)} />
            ))}
          </View>
        </Card>
        <Card>
          <H2>Facilities</H2>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
            {FAC.map((l) => (
              <Chip
                key={l}
                label={l}
                on={fac.includes(l)}
                onPress={() => setFac(fac.includes(l) ? fac.filter((x) => x !== l) : [...fac, l])}
              />
            ))}
          </View>
        </Card>
      </ScrollView>
      <Footer style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Btn
          label="Clear all"
          kind="ghost"
          onPress={() => {
            setPrice(2000);
            setDist(3);
            setRate(0);
            setKind(0);
            setFac([]);
          }}
          style={{ paddingHorizontal: 8 }}
        />
        <Btn
          label={count ? `Show ${count} venue${count === 1 ? "" : "s"}` : "No venues match"}
          kind={count ? "primary" : "off"}
          onPress={goBack}
          style={{ flex: 1 }}
        />
      </Footer>
    </Screen>
  );
}
