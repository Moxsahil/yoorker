import { Image } from "expo-image";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DAYS, PLACES, rupees } from "../data";
import { KeyValue, Stars, StateIcon, Timeline } from "../kit";
import { face, radius, useTheme } from "../theme";
import {
  Avatar,
  Banner,
  BookingBar,
  Btn,
  Chip,
  Group,
  NavBar,
  Screen,
  ScrollView,
  Txt,
  back,
  go,
} from "../ui";

const swap = (screen: string) => router.replace({ pathname: "/[screen]", params: { screen } });

const REVIEWS = [
  {
    who: "Rohan S.",
    tone: 1,
    stars: 5,
    when: "2 days ago",
    sport: "Football",
    text: "Best lights in Sector 52. Surface is new and the staff had bibs ready when we walked in.",
  },
  {
    who: "Neha K.",
    tone: 3,
    stars: 4,
    when: "Last week",
    sport: "Box cricket",
    text: "Good nets and the bowling machine works. Parking fills up after 8 PM on weekends.",
  },
  {
    who: "Ishaan M.",
    tone: 2,
    stars: 5,
    when: "2 weeks ago",
    sport: "Football",
    text: "Booked at 5 PM for 7 PM and the gate code worked first time. Showers were clean.",
  },
  {
    who: "Kabir M.",
    tone: 4,
    stars: 3,
    when: "3 weeks ago",
    sport: "Football",
    text: "Fine pitch, but the 10 PM slot started late because the group before us overran.",
  },
];

export function Reviews() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const dist = [62, 24, 9, 3, 2];
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Reviews" sub="Kickback Turf" />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 60 }}
      >
        <View style={{ flexDirection: "row", gap: 20, alignItems: "center" }}>
          <View style={{ alignItems: "center", width: 110 }}>
            <Text style={{ fontFamily: face(800), fontSize: 48, lineHeight: 54, color: t.c.ink }}>
              4.6
            </Text>
            <Stars value={4.6} />
            <Txt v="caption" c="ink2" style={{ marginTop: 4 }}>
              208 reviews
            </Txt>
          </View>
          <View style={{ flex: 1, gap: 5 }}>
            {dist.map((pct, i) => (
              <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Txt v="caption" c="ink2" num style={{ width: 10 }}>
                  {5 - i}
                </Txt>
                <View
                  style={{
                    flex: 1,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: t.c.fill,
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      width: `${pct}%`,
                      height: "100%",
                      borderRadius: 3,
                      backgroundColor: t.c.ink,
                    }}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 20 }}>
          {[
            ["Good surface", 86],
            ["Bright lights", 64],
            ["Easy parking", 41],
            ["On time", 38],
          ].map(([k, n]) => (
            <Chip key={k as string} label={`${k} · ${n}`} />
          ))}
        </View>
        <Txt v="title3" style={{ fontFamily: face(700), marginTop: 26, marginBottom: 8 }}>
          What players say
        </Txt>
        {REVIEWS.map((r, i) => (
          <View
            key={r.who}
            style={{
              paddingVertical: 16,
              borderTopWidth: i ? 1 : 0,
              borderTopColor: t.c.line,
              gap: 8,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Avatar
                initials={r.who
                  .split(" ")
                  .map((x) => x[0])
                  .join("")}
                tone={r.tone}
              />
              <View style={{ flex: 1 }}>
                <Txt v="label">{r.who}</Txt>
                <Txt v="caption" c="ink2">
                  {r.sport} · {r.when}
                </Txt>
              </View>
              <Stars value={r.stars} size={14} />
            </View>
            <Txt>{r.text}</Txt>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

export function NoTimes() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Pick a slot" sub="Kickback Turf" />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <ScrollView
          horizontal
          contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingTop: 8 }}
        >
          {DAYS.slice(0, 6).map((d, i) => (
            <View
              key={i}
              style={{
                width: 54,
                height: 74,
                borderRadius: radius.md,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: i === 0 ? t.c.ink : t.c.card,
                borderWidth: i === 0 ? 0 : 1,
                borderColor: t.c.line,
              }}
            >
              <Text
                style={{
                  fontFamily: face(500),
                  fontSize: 12,
                  color: i === 0 ? t.c.canvas : t.c.ink2,
                }}
              >
                {d.day}
              </Text>
              <Text
                style={{
                  fontFamily: face(700),
                  fontSize: 20,
                  lineHeight: 24,
                  color: i === 0 ? t.c.canvas : t.c.ink,
                }}
              >
                {d.date}
              </Text>
              <Text
                style={{
                  fontFamily: face(600),
                  fontSize: 11,
                  color: i === 0 ? t.c.canvas : t.c.ink2,
                }}
              >
                {i === 0 ? "Full" : d.hint}
              </Text>
            </View>
          ))}
        </ScrollView>
        <View style={{ alignItems: "center", paddingHorizontal: 32, paddingTop: 36, gap: 8 }}>
          <StateIcon icon="calendar" tone="neutral" />
          <Txt v="title2" center style={{ marginTop: 10 }}>
            Today is fully booked
          </Txt>
          <Txt c="ink2" center>
            Every pitch is taken until closing at 1 AM. Tomorrow&apos;s first free time is 6:00 AM.
          </Txt>
          <Btn
            label="See tomorrow"
            style={{ marginTop: 12, alignSelf: "center" }}
            onPress={() => go("slots")}
          />
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 36 }}>
          <Txt v="title3" style={{ fontFamily: face(700), marginBottom: 12 }}>
            Free tonight nearby
          </Txt>
          {[
            [PLACES[1], ["7:00 PM", "9:00 PM"]],
            [PLACES[4], ["6:00 PM", "8:00 PM", "10:00 PM"]],
          ].map(([p, times]) => {
            const place = p as (typeof PLACES)[number];
            return (
              <View
                key={place.id}
                style={{
                  paddingVertical: 12,
                  borderTopWidth: 1,
                  borderTopColor: t.c.line,
                  gap: 10,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <Image
                    source={place.photo}
                    style={{ width: 48, height: 48, borderRadius: radius.sm }}
                    contentFit="cover"
                  />
                  <View style={{ flex: 1 }}>
                    <Txt v="label">{place.name}</Txt>
                    <Txt v="caption" c="ink2">
                      {place.area} · {place.km} · from {rupees(place.from)}
                    </Txt>
                  </View>
                </View>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {(times as string[]).map((x) => (
                    <Chip key={x} label={x} onPress={() => go("venue", { id: place.id })} />
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </Screen>
  );
}

export function LatePaid() {
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar
          left={<View />}
          right={<Btn label="Close" kind="ghost" size="sm" onPress={back} />}
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 180 }}>
        <View style={{ alignItems: "center", marginTop: 8 }}>
          <StateIcon icon="clock" tone="warning" size={80} />
          <Txt v="title1" center style={{ marginTop: 20 }}>
            Your payment came in late
          </Txt>
          <Txt c="ink2" center style={{ marginTop: 8 }}>
            The 5-minute hold ended before your payment reached the venue, so nothing was booked.
            All of it is coming back to you.
          </Txt>
        </View>
        <Group style={{ padding: 16, marginTop: 24, gap: 10 }}>
          <KeyValue k="Kickback Turf, Pitch A" v="Tonight, 6 – 7 PM" />
          <KeyValue k="Paid" v="₹1,320" strong />
        </Group>
        <View style={{ marginTop: 24 }}>
          <Timeline
            steps={[
              { title: "Hold ended", sub: "2:30 PM", state: "done" },
              { title: "Payment arrived", sub: "2:31 PM, one minute late", state: "done" },
              {
                title: "Full refund started",
                sub: "Back in your account in 3 to 5 working days",
                state: "now",
              },
            ]}
          />
        </View>
        <View style={{ marginTop: 20 }}>
          <Banner tone="success" text="Pitch A at 6 PM is still free. Book it again in one tap." />
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta="Book it again"
        onPress={() => swap("checkout")}
        secondary={{ label: "Pick another time", onPress: () => swap("slots") }}
      />
    </Screen>
  );
}
