import { appSessionSchema, otpRequestResponseSchema } from "@yoorker/contracts";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Linking, Pressable, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api, messageOf } from "@/api/client";
import { googleIdToken } from "@/api/google";
import { useSession } from "@/api/session";
import { LOGIN_HERO } from "@/data/images";
import type { SportId } from "@/data";
import { phoneLabel } from "@/format";
import { useHere, type LocationStatus } from "@/location";

import { Wordmark } from "../brand";
import { AREAS, SPORTS, sportImg } from "../data";
import { Icon } from "../icons";
import { face, radius, type, useTheme } from "../theme";
import {
  BookingBar,
  Btn,
  Chip,
  Field,
  Group,
  BackBtn,
  Input,
  MapImage,
  MeDot,
  Otp,
  PricePin,
  Row,
  Screen,
  ScrollView,
  Steps,
  Toggle,
  Txt,
  back,
  go,
} from "../ui";

export function afterSignIn(location: LocationStatus) {
  if (location === "on") router.replace("/home");
  else router.replace({ pathname: "/[screen]", params: { screen: "location", from: "signin" } });
}

export function SignIn() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const session = useSession();
  const here = useHere();
  const [busy, setBusy] = useState(false);
  const art = Math.min(470, height * 0.52);
  const withGoogle = async () => {
    setBusy(true);
    try {
      const idToken = await googleIdToken();
      if (!idToken) return;
      const signed = await api("/auth/app/google", appSessionSchema, {
        method: "POST",
        body: { idToken },
      });
      session.start(signed);
      afterSignIn(here.status);
    } catch (error) {
      Alert.alert("Couldn't sign in", error instanceof Error ? error.message : messageOf(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen lightStatus>
      <View style={{ height: art }}>
        <Image source={LOGIN_HERO} style={{ flex: 1 }} contentFit="cover" contentPosition="top" />
        <LinearGradient
          colors={[t.dark ? "rgba(11, 13, 11, 0)" : "rgba(255, 255, 255, 0)", t.c.canvas]}
          style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 160 }}
        />
        {__DEV__ && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/screens")}
            style={({ pressed }) => ({
              position: "absolute",
              top: insets.top + 10,
              right: 16,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              height: 34,
              paddingHorizontal: 14,
              borderRadius: radius.full,
              backgroundColor: "rgba(18, 20, 18, 0.55)",
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Icon name="list" size={16} color="#ffffff" />
            <Text style={{ fontFamily: face(600), fontSize: 13, color: "#ffffff" }}>
              All screens
            </Text>
          </Pressable>
        )}
      </View>
      <View
        style={{
          flex: 1,
          paddingHorizontal: 20,
          marginTop: -28,
          paddingBottom: insets.bottom + 12,
        }}
      >
        <Wordmark width={104} dark={t.dark} />
        <Txt v="display" style={{ marginTop: 10 }}>
          Your next game is a few taps away
        </Txt>
        <Txt c="ink2" style={{ marginTop: 10 }}>
          Turfs and courts near you, in any city. Book a slot, split it with friends, show the
          ticket at the gate.
        </Txt>
        <View style={{ flex: 1 }} />
        <View style={{ gap: 10 }}>
          <Btn
            label={busy ? "Signing in…" : "Continue with Google"}
            icon="google"
            kind="ink"
            block
            disabled={busy}
            onPress={withGoogle}
          />
          {__DEV__ && (
            <Btn
              label="Test sign-in with a phone code"
              icon="phone"
              kind="secondary"
              block
              onPress={() => go("phone", { purpose: "signin" })}
            />
          )}
        </View>
        <Txt v="caption" c="ink2" center style={{ marginTop: 16 }}>
          By continuing you agree to our{" "}
          <Text style={{ color: t.c.ink, textDecorationLine: "underline" }}>Terms</Text> and{" "}
          <Text style={{ color: t.c.ink, textDecorationLine: "underline" }}>Privacy policy</Text>.
        </Txt>
      </View>
    </Screen>
  );
}

export function Code() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ challengeId?: string; phone?: string }>();
  const session = useSession();
  const here = useHere();
  const [challengeId, setChallengeId] = useState(params.challengeId);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(24);
  const phone = params.phone && challengeId ? params.phone : null;
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  const verify = async (value: string) => {
    try {
      const signed = await api("/auth/app/otp/verify", appSessionSchema, {
        method: "POST",
        body: { challengeId, code: value },
      });
      session.start(signed);
      afterSignIn(here.status);
    } catch (e) {
      setError(messageOf(e));
      setCode("");
    }
  };
  const resend = async () => {
    setLeft(30);
    if (!phone) return;
    try {
      const asked = await api("/auth/otp/request", otpRequestResponseSchema, {
        method: "POST",
        body: { phone },
      });
      setChallengeId(asked.challengeId);
      setError(null);
    } catch (e) {
      setError(messageOf(e));
    }
  };
  const onChange = (s: string) => {
    setCode(s);
    setError(null);
    if (s.length < 6) return;
    if (phone) void verify(s);
    else setTimeout(() => go("sports"), 250);
  };
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <View style={{ height: 52, paddingHorizontal: 16, justifyContent: "center" }}>
          <BackBtn />
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, marginTop: 12 }}>
        <Txt v="title1">{phone ? "Enter the code" : "Check your email"}</Txt>
        {phone ? (
          <Txt c="ink2" style={{ marginTop: 8 }}>
            Enter the 6-digit code for{" "}
            <Text style={{ fontFamily: face(600), color: t.c.ink }}>{phoneLabel(phone)}</Text>. A
            test API prints it in its log instead of sending a text.
          </Txt>
        ) : (
          <Txt c="ink2" style={{ marginTop: 8 }}>
            Enter the 6-digit code we sent to{" "}
            <Text style={{ fontFamily: face(600), color: t.c.ink }}>arjun@gmail.com</Text>.{" "}
            <Text style={{ fontFamily: face(600), color: t.c.brand }} onPress={back}>
              Change
            </Text>
          </Txt>
        )}
        <View style={{ marginTop: 28 }}>
          <Otp value={code} onChange={onChange} />
        </View>
        {error && (
          <Txt v="callout" c="danger" style={{ marginTop: 12 }}>
            {error}
          </Txt>
        )}
        <View style={{ marginTop: 14, flexDirection: "row", alignItems: "center" }}>
          {left > 0 ? (
            <Txt v="caption" c="ink2">
              Didn&apos;t get it? {phone ? "Check the API log" : "Check spam"}, or resend in{" "}
              <Text
                style={{ fontFamily: face(600), color: t.c.ink, fontVariant: ["tabular-nums"] }}
              >
                0:{String(left).padStart(2, "0")}
              </Text>
            </Txt>
          ) : (
            <Btn label="Resend code" kind="ghost" size="sm" onPress={() => void resend()} />
          )}
        </View>
        {!phone && (
          <Btn
            label="Open Gmail"
            icon="mail"
            kind="secondary"
            size="md"
            style={{ marginTop: 22 }}
            onPress={() => Linking.openURL("googlegmail://").catch(() => undefined)}
          />
        )}
      </View>
    </Screen>
  );
}

export function OnboardTop({ at, of = 6, skip }: { at?: number; of?: number; skip?: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingTop: insets.top,
        height: insets.top + 52,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <BackBtn />
      {at === undefined ? <View style={{ flex: 1 }} /> : <Steps at={at} of={of} />}
      {skip ? (
        <Pressable onPress={skip} hitSlop={10}>
          <Text style={[type.label, { color: t.c.ink2 }]}>Skip</Text>
        </Pressable>
      ) : (
        <View style={{ width: 34 }} />
      )}
    </View>
  );
}

export function Sports() {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const [picked, setPicked] = useState<SportId[]>(["football", "cricket", "padel"]);
  const w = (width - 40 - 10) / 2;
  const toggle = (id: SportId) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <Screen>
      <OnboardTop at={1} skip={() => go("level")} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 160 }}
      >
        <Txt v="title1">What do you play?</Txt>
        <Txt c="ink2" style={{ marginTop: 6 }}>
          Pick one or more. We&apos;ll put these first on Home and in search.
        </Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
          {SPORTS.map((s) => {
            const on = picked.includes(s.id);
            return (
              <Pressable
                key={s.id}
                onPress={() => toggle(s.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={s.name}
                style={{
                  width: w,
                  height: 72,
                  borderRadius: radius.lg,
                  paddingHorizontal: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  backgroundColor: on ? t.c.brandSoft : t.c.card,
                  borderWidth: on ? 2 : 1,
                  borderColor: on ? t.c.brand : t.c.line,
                }}
              >
                <Image
                  source={sportImg(s.id)}
                  style={{ width: 44, height: 44 }}
                  contentFit="contain"
                />
                <Txt v="label" style={{ flex: 1 }} lines={1}>
                  {s.name}
                </Txt>
                {on && (
                  <View
                    style={{
                      position: "absolute",
                      top: 8,
                      right: 8,
                      width: 20,
                      height: 20,
                      borderRadius: 10,
                      backgroundColor: t.c.brand,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon name="check" size={12} color={t.c.onBrand} weight="bold" />
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta="Continue"
        note={
          picked.length
            ? `${picked.length} picked · you can change these in Profile`
            : "Pick at least one, or skip"
        }
        onPress={() => picked.length && go("level")}
      />
    </Screen>
  );
}

export function Location() {
  const t = useTheme();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const here = useHere();
  const [manual, setManual] = useState(false);
  const [area, setArea] = useState<string | null>(null);
  const live = from === "signin";
  const home = () => router.replace("/home");
  const allow = async () => {
    await here.ask();
    home();
  };
  return (
    <Screen>
      {live ? <OnboardTop skip={home} /> : <OnboardTop at={4} skip={() => go("details")} />}
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 200 }}
      >
        <View
          style={{
            height: 300,
            borderRadius: radius.xl,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: t.c.line,
          }}
        >
          <MapImage />
          <View
            style={{
              position: "absolute",
              left: "16%",
              top: "17%",
              width: "68%",
              height: "66%",
              borderRadius: 999,
              borderWidth: 1.5,
              borderStyle: "dashed",
              borderColor: t.c.info,
              backgroundColor: "rgba(36, 87, 197, 0.06)",
            }}
          />
          <PricePin label="₹1,200" style={{ left: "16%", top: "26%" }} />
          <PricePin label="₹1,600" style={{ left: "62%", top: "33%" }} />
          <PricePin label="₹1,400" style={{ left: "50%", top: "68%" }} />
          <MeDot style={{ left: "50%", top: "50%" }} />
        </View>
        <Txt v="title1" style={{ marginTop: 24 }}>
          Find the turfs closest to you
        </Txt>
        <Txt c="ink2" style={{ marginTop: 8 }}>
          We sort venues by distance and show what&apos;s open near you. Location is used only while
          the app is open.
        </Txt>
        {manual && (
          <View style={{ marginTop: 20, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {AREAS.map((a) => (
              <Chip key={a} label={a} selected={area === a} onPress={() => setArea(a)} />
            ))}
          </View>
        )}
      </ScrollView>
      {live ? (
        <BookingBar
          stacked
          cta={here.status === "blocked" ? "Turn on in Settings" : "Use my location"}
          icon="locate"
          onPress={() => void allow()}
          secondary={{ label: "Not now", onPress: home }}
        />
      ) : (
        <BookingBar
          stacked
          cta={manual ? (area ? `Use ${area}` : "Pick an area") : "Use my location"}
          icon={manual ? undefined : "locate"}
          onPress={() => (manual ? area && go("details") : go("details"))}
          secondary={
            manual
              ? { label: "Use my location instead", onPress: () => setManual(false) }
              : { label: "Choose an area instead", onPress: () => setManual(true) }
          }
        />
      )}
    </Screen>
  );
}

export function Details() {
  const t = useTheme();
  const [name, setName] = useState("Arjun Kapoor");
  const [phone, setPhone] = useState("98765 43210");
  const [wa, setWa] = useState(true);
  const [remind, setRemind] = useState(true);
  return (
    <Screen>
      <OnboardTop at={5} skip={() => go("notify")} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 14,
          paddingBottom: 160,
          gap: 18,
        }}
      >
        <View>
          <Txt v="title1">Last thing, your details</Txt>
          <Txt c="ink2" style={{ marginTop: 6 }}>
            Venues see your first name on the booking.
          </Txt>
        </View>
        <Field label="Full name">
          <Input value={name} onChangeText={setName} placeholder="Your name" />
        </Field>
        <Field
          label={
            <Text>
              Mobile number{" "}
              <Text style={{ fontFamily: face(400), color: t.c.ink2 }}>· optional</Text>
            </Text>
          }
          hint="Only for tickets and reminders on WhatsApp."
        >
          <Input
            value={phone}
            onChangeText={setPhone}
            prefix="+91"
            keyboardType="phone-pad"
            maxLength={11}
          />
        </Field>
        <Group>
          <Row
            first
            icon="whatsapp"
            inset={false}
            title="WhatsApp updates"
            sub="Tickets, reminders, split payments"
            right={
              <Toggle
                on={wa && phone.length > 0}
                onChange={() => setWa((v) => !v)}
                label="WhatsApp updates"
              />
            }
          />
          <Row
            icon="bell-simple"
            inset={false}
            title="Game reminders"
            sub="An hour before you play"
            right={
              <Toggle on={remind} onChange={() => setRemind((v) => !v)} label="Game reminders" />
            }
          />
        </Group>
      </ScrollView>
      <BookingBar stacked cta="Continue" onPress={() => go("notify")} />
    </Screen>
  );
}
