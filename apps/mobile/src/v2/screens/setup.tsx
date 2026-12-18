import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Platform, Pressable, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

import { AREAS } from "../data";
import { Icon, type IconName } from "../icons";
import { Sheet } from "../kit";
import { face, radius, type, useV2 } from "../theme";
import {
  BookingBar,
  Btn,
  Field,
  Group,
  Input,
  NavBar,
  Row,
  Screen,
  ScrollView,
  Seg,
  Txt,
  back,
  go,
  tab,
} from "../ui";
import { OnboardTop } from "./start";

export function Splash() {
  const t = useV2();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  return (
    <View style={{ flex: 1, backgroundColor: t.c.pitch }}>
      <StatusBar style="light" />
      <View
        style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, flexDirection: "row" }}
      >
        {Array.from({ length: Math.ceil(width / 48) }, (_, i) => (
          <View
            key={i}
            style={{ width: 48, backgroundColor: i % 2 ? "rgba(0, 0, 0, 0.08)" : "transparent" }}
          />
        ))}
      </View>
      <Svg width={width} height={height} style={{ position: "absolute" }}>
        <Rect
          x={24}
          y={insets.top + 24}
          width={width - 48}
          height={height - insets.top - insets.bottom - 48}
          rx={6}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.22}
          strokeWidth={2}
        />
        <Line
          x1={24}
          y1={height / 2}
          x2={width - 24}
          y2={height / 2}
          stroke="#ffffff"
          strokeOpacity={0.22}
          strokeWidth={2}
        />
        <Circle
          cx={width / 2}
          cy={height / 2}
          r={78}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.22}
          strokeWidth={2}
        />
        <Circle cx={width / 2 + 56} cy={height / 2 + 64} r={26} fill={t.c.volt} />
        <Path
          d={`M${width / 2 + 34} ${height / 2 + 54}c14 9 30 9 44 0M${width / 2 + 34} ${height / 2 + 74}c14-9 30-9 44 0`}
          fill="none"
          stroke={t.c.onVolt}
          strokeOpacity={0.45}
          strokeWidth={2.5}
        />
      </Svg>
      <View style={{ alignItems: "center", paddingTop: insets.top + height * 0.18 }}>
        <Text
          style={{ fontFamily: face(800), fontSize: 52, letterSpacing: -1.5, color: "#ffffff" }}
        >
          Yoorker
        </Text>
        <Text style={[type.bodyLg, { color: "#ffffff", opacity: 0.85, marginTop: 4 }]}>
          Book a turf. Split the bill. Play.
        </Text>
      </View>
      <View
        style={{ position: "absolute", left: 20, right: 20, bottom: insets.bottom + 24, gap: 12 }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => go("signin")}
          style={({ pressed }) => ({
            height: 52,
            borderRadius: radius.full,
            backgroundColor: "#ffffff",
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text style={{ fontFamily: face(700), fontSize: 16, color: "#0a6b45" }}>Get started</Text>
        </Pressable>
        <Text style={[type.caption, { color: "#ffffff", opacity: 0.75, textAlign: "center" }]}>
          Turfs and courts across Gurugram
        </Text>
      </View>
    </View>
  );
}

const LEVELS: { id: string; title: string; sub: string; bars: number }[] = [
  { id: "fun", title: "Just for fun", sub: "Casual games with friends, no pressure.", bars: 1 },
  { id: "regular", title: "Regular", sub: "I play most weeks and know the rules.", bars: 2 },
  { id: "serious", title: "Competitive", sub: "Leagues, tournaments and serious games.", bars: 3 },
];

export function Level() {
  const t = useV2();
  const [pick, setPick] = useState("regular");
  return (
    <Screen>
      <OnboardTop at={2} of={6} skip={() => go("times")} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 160 }}
      >
        <Txt v="title1">How do you play?</Txt>
        <Txt c="ink2" style={{ marginTop: 6 }}>
          We&apos;ll suggest pitches and open games that suit your level.
        </Txt>
        <View style={{ gap: 10, marginTop: 22 }}>
          {LEVELS.map((l) => {
            const on = l.id === pick;
            return (
              <Pressable
                key={l.id}
                onPress={() => setPick(l.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 16,
                  padding: 16,
                  borderRadius: radius.lg,
                  backgroundColor: on ? t.c.brandSoft : t.c.card,
                  borderWidth: on ? 2 : 1,
                  borderColor: on ? t.c.brand : t.c.line,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 3, width: 28 }}>
                  {[1, 2, 3].map((b) => (
                    <View
                      key={b}
                      style={{
                        width: 6,
                        height: 8 + b * 6,
                        borderRadius: 2,
                        backgroundColor: b <= l.bars ? t.c.brand : t.c.line,
                      }}
                    />
                  ))}
                </View>
                <View style={{ flex: 1 }}>
                  <Txt v="label" style={{ fontSize: 16, lineHeight: 22 }}>
                    {l.title}
                  </Txt>
                  <Txt v="caption" c="ink2">
                    {l.sub}
                  </Txt>
                </View>
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    borderWidth: on ? 7 : 1.5,
                    borderColor: on ? t.c.brand : t.c.lineStrong,
                  }}
                />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta="Continue"
        note="You can change this in Profile"
        onPress={() => go("times")}
      />
    </Screen>
  );
}

const TIMES: { id: string; title: string; sub: string; icon: IconName }[] = [
  { id: "early", title: "Early morning", sub: "5 – 8 AM", icon: "sunrise" },
  { id: "morning", title: "Morning", sub: "8 AM – 12 PM", icon: "sun" },
  { id: "afternoon", title: "Afternoon", sub: "12 – 5 PM", icon: "sun-dim" },
  { id: "evening", title: "Evening", sub: "5 – 9 PM", icon: "moon-stars" },
  { id: "night", title: "Late night", sub: "9 PM – 1 AM", icon: "moon" },
];

export function Times() {
  const t = useV2();
  const { width } = useWindowDimensions();
  const [days, setDays] = useState<"weekdays" | "weekends" | "both">("both");
  const [picked, setPicked] = useState<string[]>(["evening", "night"]);
  const w = (width - 40 - 10) / 2;
  return (
    <Screen>
      <OnboardTop at={3} of={6} skip={() => go("location")} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 160 }}
      >
        <Txt v="title1">When do you usually play?</Txt>
        <Txt c="ink2" style={{ marginTop: 6 }}>
          We&apos;ll show these times first when you look for a slot.
        </Txt>
        <View style={{ marginTop: 22 }}>
          <Seg
            items={[
              ["weekdays", "Weekdays"],
              ["weekends", "Weekends"],
              ["both", "Both"],
            ]}
            value={days}
            onChange={setDays}
          />
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 16 }}>
          {TIMES.map((x) => {
            const on = picked.includes(x.id);
            return (
              <Pressable
                key={x.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() =>
                  setPicked((p) => (p.includes(x.id) ? p.filter((y) => y !== x.id) : [...p, x.id]))
                }
                style={{
                  width: w,
                  padding: 14,
                  gap: 10,
                  borderRadius: radius.lg,
                  backgroundColor: on ? t.c.brandSoft : t.c.card,
                  borderWidth: on ? 2 : 1,
                  borderColor: on ? t.c.brand : t.c.line,
                }}
              >
                <Icon name={x.icon} size={26} color={on ? t.c.brand : t.c.ink} />
                <View>
                  <Txt v="label">{x.title}</Txt>
                  <Txt v="caption" c="ink2" num>
                    {x.sub}
                  </Txt>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta="Continue"
        note={`${picked.length} picked · ${days === "both" ? "every day" : days}`}
        onPress={() => go("location")}
      />
    </Screen>
  );
}

function Banner({ title, body, when }: { title: string; body: string; when: string }) {
  const t = useV2();
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 12,
        padding: 12,
        borderRadius: 18,
        backgroundColor: t.c.card,
        borderWidth: 1,
        borderColor: t.c.line,
        boxShadow: t.shadow1,
      }}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 9,
          backgroundColor: "#0a6b45",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontFamily: face(800), fontSize: 18, color: "#ffffff" }}>Y</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Txt v="label" style={{ fontSize: 14 }}>
            {title}
          </Txt>
          <Txt v="caption" c="ink2" style={{ fontSize: 12 }}>
            {when}
          </Txt>
        </View>
        <Txt v="caption" c="ink2">
          {body}
        </Txt>
      </View>
    </View>
  );
}

export function Notify() {
  const t = useV2();
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: 180 }}>
        <View
          style={{
            marginHorizontal: 20,
            padding: 16,
            paddingTop: 20,
            borderRadius: radius.xl,
            backgroundColor: t.c.surface,
            gap: 10,
          }}
        >
          <Txt v="caption" c="ink2" center style={{ fontFamily: face(600), marginBottom: 4 }}>
            Thursday 18 December
          </Txt>
          <Banner
            title="Your game is in 2 hours"
            body="Kickback Turf, Pitch A at 6 PM. Gate code 7K2M."
            when="4:00 PM"
          />
          <Banner
            title="Rohan paid his share"
            body="₹280 is on its way back to you."
            when="2:14 PM"
          />
          <Banner
            title="You're booked"
            body="Tonight, 6 – 7 PM at Kickback Turf."
            when="11:20 AM"
          />
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 28 }}>
          <Txt v="title1">Know when it matters</Txt>
          <Txt c="ink2" style={{ marginTop: 8 }}>
            We tell you when a booking is confirmed, two hours before you play, and when friends pay
            their share. Offers only if you ask for them.
          </Txt>
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta="Turn on notifications"
        icon="bell-ringing"
        onPress={() => tab("home")}
        secondary={{ label: "Not now", onPress: () => tab("home") }}
      />
    </Screen>
  );
}

const COUNTS: Record<string, number> = {
  "Sector 29": 12,
  "Golf Course Road": 9,
  "DLF Phase 4": 7,
  "Sohna Road": 6,
  "Cyber City": 4,
  "Sector 56": 5,
};

export function Area() {
  const t = useV2();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const list = AREAS.filter((a) => a.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Choose your area" />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 60 }}>
        <View style={{ paddingHorizontal: 20, marginTop: 8 }}>
          <Input value={q} onChangeText={setQ} placeholder="Area or city" />
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
          <Group>
            <Row
              first
              lead={<Icon name="locate" size={22} color={t.c.brand} fill />}
              title="Use current location"
              sub="Sector 29, Gurugram"
              onPress={back}
            />
          </Group>
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
          <Txt
            v="caption"
            c="ink2"
            style={{ fontFamily: face(600), marginBottom: 8, paddingHorizontal: 4 }}
          >
            {q ? "Matching areas" : "Popular in Gurugram"}
          </Txt>
          {list.length ? (
            <Group>
              {list.map((a, i) => (
                <Row
                  key={a}
                  first={i === 0}
                  icon="map-line"
                  title={a}
                  value={`${COUNTS[a]} venues`}
                  chevron
                  onPress={back}
                />
              ))}
            </Group>
          ) : (
            <Txt c="ink2" style={{ paddingHorizontal: 4 }}>
              We&apos;re not there yet. Try a nearby area, or Gurugram for now.
            </Txt>
          )}
        </View>
        {!q && (
          <View style={{ paddingHorizontal: 20, marginTop: 24 }}>
            <Txt
              v="caption"
              c="ink2"
              style={{ fontFamily: face(600), marginBottom: 8, paddingHorizontal: 4 }}
            >
              Other cities
            </Txt>
            <Group>
              <Row first icon="globe" title="Delhi" value="Coming soon" />
              <Row icon="globe" title="Noida" value="Coming soon" />
            </Group>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

export function Phone() {
  const t = useV2();
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState("");
  const digits = phone.replace(/\D/g, "");
  const shown = digits.length > 5 ? digits.slice(0, 5) + " " + digits.slice(5, 10) : digits;
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 160, gap: 20 }}
      >
        <View style={{ marginTop: 8 }}>
          <Txt v="title1">Your mobile number</Txt>
          <Txt c="ink2" style={{ marginTop: 8 }}>
            The venue calls this number if anything changes with your booking. We don&apos;t send
            texts.
          </Txt>
        </View>
        <Field label="Mobile number">
          <Input
            value={shown}
            onChangeText={setPhone}
            prefix="+91"
            keyboardType="phone-pad"
            autoFocus
            maxLength={11}
          />
        </Field>
        <View
          style={{
            flexDirection: "row",
            gap: 12,
            padding: 14,
            borderRadius: radius.md,
            backgroundColor: t.c.surface,
          }}
        >
          <Icon name="shield" size={20} color={t.c.ink} />
          <View style={{ flex: 1 }}>
            <Txt v="label" style={{ fontSize: 14 }}>
              Who sees it
            </Txt>
            <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
              Only the venues you book with, and only for your bookings. Change it any time in Edit
              profile.
            </Txt>
          </View>
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta={digits.length === 10 ? "Save number" : "Enter 10 digits"}
        onPress={() => digits.length === 10 && back()}
      />
    </Screen>
  );
}

export function Join() {
  const t = useV2();
  const to = (screen: string) => router.replace({ pathname: "/v2/[screen]", params: { screen } });
  return (
    <Sheet
      title="Sign in to book"
      footer={
        <>
          {Platform.OS === "ios" && (
            <Btn
              label="Continue with Apple"
              icon="apple"
              kind="ink"
              block
              onPress={() => to("checkout")}
            />
          )}
          <Btn
            label="Continue with Google"
            icon="google"
            kind={Platform.OS === "ios" ? "secondary" : "ink"}
            block
            onPress={() => to("checkout")}
          />
          <Btn
            label="Continue with email"
            icon="mail"
            kind="secondary"
            block
            onPress={() => to("code")}
          />
          <Btn label="Not now" kind="ghost" block onPress={back} />
        </>
      }
    >
      <View style={{ paddingHorizontal: 20, paddingTop: 4, gap: 12 }}>
        <Txt c="ink2">
          So the venue knows who&apos;s coming, and your gate code waits for you in Bookings.
        </Txt>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Icon name="lock" size={16} color={t.c.brand} />
          <Txt v="caption" c="ink2">
            Nothing is held or charged until you pay.
          </Txt>
        </View>
      </View>
    </Sheet>
  );
}
