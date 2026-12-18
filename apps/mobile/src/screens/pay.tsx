import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PHOTOS } from "@/data/images";

import { DAYS, PLACES, rupees } from "../data";
import { Icon, type IconName } from "../icons";
import { KeyValue, Sheet, Stars, StateIcon, Timeline } from "../kit";
import { face, radius, type, useTheme } from "../theme";
import {
  Avatar,
  Banner,
  BookingBar,
  Btn,
  Chip,
  Group,
  NavBar,
  Radio,
  Screen,
  ScrollView,
  Txt,
  back,
  go,
} from "../ui";

const swap = (screen: string) => router.replace({ pathname: "/[screen]", params: { screen } });

export function BookSheet() {
  const t = useTheme();
  return (
    <Sheet
      title="Confirm booking"
      footer={
        <>
          <Btn label="Pay ₹1,420" icon="lock" block onPress={() => swap("pay")} />
          <Btn
            label="Split with friends first"
            kind="ghost"
            block
            onPress={() => swap("checkout")}
          />
        </>
      }
    >
      <View style={{ paddingHorizontal: 20, paddingTop: 6, gap: 16 }}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <Image
            source={PHOTOS.kbt[0]}
            style={{ width: 56, height: 56, borderRadius: radius.md }}
            contentFit="cover"
          />
          <View style={{ flex: 1 }}>
            <Txt v="label" style={{ fontSize: 16, lineHeight: 22 }}>
              Kickback Turf · Pitch A
            </Txt>
            <Txt v="caption" c="ink2">
              Thu 18 Dec · 6:00 – 7:00 PM · 5-a-side
            </Txt>
          </View>
        </View>
        <View style={{ gap: 10, paddingTop: 14, borderTopWidth: 1, borderTopColor: t.c.line }}>
          <KeyValue k="1 hour" v="₹1,400" />
          <KeyValue k="Booking fee" v="₹20" />
          <View style={{ height: 1, backgroundColor: t.c.line }} />
          <KeyValue k="Total" v="₹1,420" strong />
        </View>
        <Pressable
          onPress={() => swap("pay")}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            padding: 14,
            borderRadius: radius.md,
            backgroundColor: t.c.surface,
          }}
        >
          <Icon name="wallet" size={22} color={t.c.ink} />
          <View style={{ flex: 1 }}>
            <Txt v="caption" c="ink2">
              Pay with
            </Txt>
            <Txt v="label">UPI · arjun@okaxis</Txt>
          </View>
          <Txt v="label" c="brand">
            Change
          </Txt>
        </Pressable>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Icon name="calendar" size={16} color={t.c.ink2} />
          <Txt v="caption" c="ink2">
            Free cancellation up to 6 hours before
          </Txt>
        </View>
      </View>
    </Sheet>
  );
}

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

type Method = { id: string; title: string; sub?: string; icon: IconName };

const SAVED: Method[] = [
  { id: "upi", title: "arjun@okaxis", sub: "UPI · default", icon: "wallet" },
];
const APPS: Method[] = [
  { id: "gpay", title: "Google Pay", icon: "phone-device" },
  { id: "phonepe", title: "PhonePe", icon: "phone-device" },
  { id: "paytm", title: "Paytm", icon: "phone-device" },
];
const OTHER: Method[] = [
  { id: "card", title: "Visa •••• 4242", sub: "Expires 08/29", icon: "card" },
  { id: "net", title: "Net banking", sub: "All major banks", icon: "bank" },
];

export function PayWith() {
  const t = useTheme();
  const [pick, setPick] = useState("upi");
  const block = (title: string, list: Method[]) => (
    <View style={{ paddingHorizontal: 20, marginTop: 14 }}>
      <Txt
        v="caption"
        c="ink2"
        style={{ fontFamily: face(600), marginBottom: 8, paddingHorizontal: 4 }}
      >
        {title}
      </Txt>
      <Group>
        {list.map((m, i) => (
          <Pressable
            key={m.id}
            onPress={() => setPick(m.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: pick === m.id }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
              minHeight: 56,
              paddingHorizontal: 16,
              paddingVertical: 10,
              borderTopWidth: i ? 1 : 0,
              borderTopColor: t.c.line,
            }}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: t.c.fill,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name={m.icon} size={20} color={t.c.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt v="label" style={{ fontSize: 16 }}>
                {m.title}
              </Txt>
              {m.sub && (
                <Txt v="caption" c="ink2">
                  {m.sub}
                </Txt>
              )}
            </View>
            <Radio on={pick === m.id} />
          </Pressable>
        ))}
      </Group>
    </View>
  );
  return (
    <Sheet
      title="Pay with"
      footer={
        <>
          <Btn
            label="Pay ₹1,320"
            icon="lock"
            block
            onPress={() => swap(pick === "card" ? "failed" : "pending")}
          />
          <View
            style={{ flexDirection: "row", gap: 6, justifyContent: "center", alignItems: "center" }}
          >
            <Icon name="shield" size={14} color={t.c.ink2} />
            <Txt v="caption" c="ink2" style={{ fontSize: 12 }}>
              Secured by Razorpay. Yoorker never sees your card number.
            </Txt>
          </View>
        </>
      }
    >
      <View style={{ paddingHorizontal: 20 }}>
        <Txt c="ink2">₹1,320 to pay for Kickback Turf, tonight 6 – 7 PM</Txt>
      </View>
      {block("Saved", SAVED)}
      {block("UPI apps on this phone", APPS)}
      {block("Other ways", OTHER)}
    </Sheet>
  );
}

export function Pending() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [left, setLeft] = useState(272);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar
          left={<View />}
          right={<Btn label="Close" kind="ghost" size="sm" onPress={back} />}
        />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 180, alignItems: "center" }}
      >
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: 48,
            backgroundColor: t.c.brandSoft,
            alignItems: "center",
            justifyContent: "center",
            marginTop: 24,
          }}
        >
          <ActivityIndicator size="large" color={t.c.brand} />
        </View>
        <Txt v="title1" center style={{ marginTop: 24 }}>
          Approve ₹1,320 in your UPI app
        </Txt>
        <Txt c="ink2" center style={{ marginTop: 8 }}>
          We sent a request to arjun@okaxis. Open your UPI app and approve it. This page updates on
          its own.
        </Txt>
        <View
          style={{
            marginTop: 20,
            paddingHorizontal: 14,
            height: 32,
            borderRadius: radius.full,
            backgroundColor: t.c.warningSoft,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Icon name="timer" size={16} color={t.c.warning} />
          <Text
            style={{
              fontFamily: face(600),
              fontSize: 13,
              color: t.c.warning,
              fontVariant: ["tabular-nums"],
            }}
          >
            Request expires in {mm}:{ss}
          </Text>
        </View>
        <View style={{ alignSelf: "stretch", marginTop: 28, gap: 14 }}>
          {[
            ["1", "Open Google Pay, PhonePe or any UPI app"],
            ["2", "Find the request from Yoorker for ₹1,320"],
            ["3", "Approve it with your UPI PIN"],
          ].map(([n, s]) => (
            <View key={n} style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  backgroundColor: t.c.fill,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={[type.label, { fontSize: 13, color: t.c.ink }]}>{n}</Text>
              </View>
              <Txt style={{ flex: 1 }}>{s}</Txt>
            </View>
          ))}
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta="I've approved it"
        onPress={() => swap("booked")}
        secondary={{ label: "Pay another way", onPress: () => swap("pay") }}
      />
    </Screen>
  );
}

export function Failed() {
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar
          left={<View />}
          right={<Btn label="Close" kind="ghost" size="sm" onPress={back} />}
        />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 180, alignItems: "center" }}
      >
        <View style={{ marginTop: 24 }}>
          <StateIcon icon="x-circle" tone="danger" size={88} />
        </View>
        <Txt v="title1" center style={{ marginTop: 24 }}>
          Payment didn&apos;t go through
        </Txt>
        <Txt c="ink2" center style={{ marginTop: 8 }}>
          Nothing is booked yet. Your slot is still held for a few minutes, so you can try again.
        </Txt>
        <View style={{ alignSelf: "stretch", marginTop: 24, gap: 10 }}>
          <Banner
            tone="warning"
            title="Pitch A, 6 PM held for 3:12"
            text="After that it goes back on sale."
          />
          <Banner text="If money left your account, it comes back on its own. Banks usually take 3 to 5 working days." />
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta="Try again"
        icon="retry"
        onPress={() => swap("pending")}
        secondary={{ label: "Pay another way", onPress: () => swap("pay") }}
      />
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
