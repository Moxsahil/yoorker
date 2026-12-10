import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from "react-native";

import { AREAS, PRICE_PINS, SPORTS, V, inr, type SportId } from "@/data";
import { LOGIN_HERO, MAP, SPORT_IMG } from "@/data/images";
import { useStore } from "@/state/store";
import { family, useTheme } from "@/theme";
import {
  Btn,
  Check,
  Divider,
  Field,
  Footer,
  Glass,
  H1,
  Icon,
  Logo,
  Photo,
  Press,
  RoundBtn,
  Screen,
  Seg,
  StepBars,
  Sub,
  T,
  goBack,
  useBottom,
  useTop,
  type IconName,
} from "@/ui";

export function Splash() {
  const { c } = useTheme();
  useEffect(() => {
    const id = setTimeout(() => router.replace("/login"), 1400);
    return () => clearTimeout(id);
  }, []);
  return (
    <Press
      onPress={() => router.replace("/login")}
      style={{ flex: 1, backgroundColor: c.red, alignItems: "center", justifyContent: "center" }}
      label="Continue"
    >
      <Logo width={295} color="#FFFFFF" seam={c.red} />
    </Press>
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function Login() {
  const t = useTheme();
  const top = useTop();
  const bottom = useBottom();
  const { set } = useStore();
  const [email, setEmail] = useState("");
  const ready = EMAIL.test(email);
  return (
    <Screen bg="bgp">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            height: 440,
            backgroundColor: "#14181C",
          }}
        >
          <Photo
            source={LOGIN_HERO}
            style={{ width: "100%", height: 440 }}
            accessibilityLabel="A cricket ball on the crease in front of the stumps"
          />
        </View>
        <View style={{ position: "absolute", left: 18, top: top + 6 }}>
          <Logo width={183} color="#FFFFFF" seam="#1A1F24" />
        </View>
        <Press
          onPress={() => router.replace("/home")}
          label="Skip"
          style={{ position: "absolute", right: 16, top: top }}
        >
          <Glass
            radius={22}
            style={{ height: 44, paddingHorizontal: 18, justifyContent: "center" }}
          >
            <T s={15} lh={20} w={600}>
              Skip
            </T>
          </Glass>
        </Press>
        <View style={{ flex: 1 }} />
        <View
          style={{
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            backgroundColor: t.c.surface,
            paddingHorizontal: 16,
            paddingTop: 26,
            paddingBottom: bottom + 10,
          }}
        >
          <H1>Log in or sign up</H1>
          <Sub style={{ marginTop: 2, marginBottom: 18 }}>
            We’ll email you a code to check it’s you.
          </Sub>
          <Field
            value={email}
            onChangeText={(v) => setEmail(v.replace(/\s/g, "").slice(0, 80))}
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            style={{ borderWidth: 1.5, borderColor: t.c.ink }}
          />
          <Btn
            label="Continue"
            kind={ready ? "primary" : "off"}
            style={{ marginTop: 12 }}
            onPress={() => {
              set({ email });
              router.push({ pathname: "/code", params: { email } });
            }}
          />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              marginTop: 18,
              marginBottom: 14,
            }}
          >
            <View style={{ flex: 1, height: 1, backgroundColor: t.c.line }} />
            <T s={14} lh={18} w={500} c="sub">
              or continue with
            </T>
            <View style={{ flex: 1, height: 1, backgroundColor: t.c.line }} />
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Btn
              label="Apple"
              kind="soft"
              style={{ flex: 1 }}
              onPress={() => router.push("/ask-name")}
            />
            <Btn
              label="Google"
              kind="soft"
              style={{ flex: 1 }}
              onPress={() => router.push("/ask-name")}
            />
          </View>
          <T s={14} lh={20} c="sub" align="center" style={{ marginTop: 40 }}>
            By continuing you agree to our{" "}
            <T s={14} lh={20} w={600} under>
              Terms
            </T>{" "}
            and{" "}
            <T s={14} lh={20} w={600} under>
              Privacy Policy
            </T>
            .
          </T>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

export function Code() {
  const t = useTheme();
  const top = useTop();
  const params = useLocalSearchParams<{ email?: string }>();
  const { email: saved } = useStore();
  const email = params.email || saved || "kabir.m@gmail.com";
  const [code, setCode] = useState("");
  const [left, setLeft] = useState(24);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    const id = setInterval(() => setLeft((l) => (l > 0 ? l - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);
  const ready = code.length === 6;
  return (
    <Screen bg="bgp">
      <View style={{ paddingTop: top, paddingHorizontal: 16 }}>
        <RoundBtn />
        <H1 style={{ marginTop: 20 }}>Enter the code</H1>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <Sub lines={1} style={{ flexShrink: 1 }}>
            Sent to {email}
          </Sub>
          <T s={16} lh={44} w={600} under onPress={goBack}>
            Change
          </T>
        </View>
        <Press
          onPress={() => input.current?.focus()}
          label="6-digit code"
          style={{ marginTop: 14, flexDirection: "row", gap: 8 }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 60,
                borderRadius: 14,
                borderWidth: i === code.length ? 2 : 1,
                borderColor: i === code.length ? t.c.ink : t.c.line2,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <T s={25} lh={30} w={700}>
                {code[i] ?? ""}
              </T>
            </View>
          ))}
        </Press>
        <TextInput
          ref={input}
          value={code}
          onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          autoFocus
          style={{ position: "absolute", opacity: 0, height: 1, width: 1 }}
        />
        <View style={{ height: 44, marginTop: 8, marginBottom: 12, justifyContent: "center" }}>
          {left > 0 ? (
            <T s={15} lh={20} c="sub">
              New code in{" "}
              <T s={15} lh={20} w={600} tab>
                0:{String(left).padStart(2, "0")}
              </T>
            </T>
          ) : (
            <T
              s={16}
              lh={22}
              w={600}
              under
              onPress={() => {
                setLeft(30);
                setCode("");
              }}
            >
              Send a new code
            </T>
          )}
        </View>
        <Btn
          label="Continue"
          kind={ready ? "primary" : "off"}
          onPress={() => router.push("/ask-name")}
        />
      </View>
    </Screen>
  );
}

function StepHeader({ n, skip }: { n: number; skip?: () => void }) {
  const top = useTop();
  return (
    <View
      style={{
        paddingTop: top,
        paddingHorizontal: 16,
        height: top + 44,
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
      }}
    >
      <RoundBtn />
      <StepBars n={n} />
      {skip ? (
        <Press
          onPress={skip}
          label="Skip"
          style={{ width: 44, height: 44, alignItems: "flex-end", justifyContent: "center" }}
        >
          <T s={15} lh={20} w={600}>
            Skip
          </T>
        </Press>
      ) : (
        <View style={{ width: 44 }} />
      )}
    </View>
  );
}

export function AskName() {
  const { set, name: saved } = useStore();
  const [name, setName] = useState("");
  const ready = name.trim().length > 1;
  return (
    <Screen bg="bgp">
      <StepHeader n={1} />
      <View style={{ paddingHorizontal: 16, marginTop: 24 }}>
        <H1>What should we call you?</H1>
        <Sub style={{ marginTop: 4 }}>Venues see this name on your booking.</Sub>
        <Field
          value={name}
          onChangeText={(v) => setName(v.slice(0, 30))}
          placeholder={saved ? "Your name" : "Your name"}
          autoComplete="name"
          style={{ marginTop: 22 }}
        />
        <Btn
          label="Continue"
          kind={ready ? "primary" : "off"}
          style={{ marginTop: 12 }}
          onPress={() => {
            set({ name: name.trim() });
            router.push("/ask-sports");
          }}
        />
      </View>
    </Screen>
  );
}

export function AskSports() {
  const t = useTheme();
  const { sports, set } = useStore();
  const params = useLocalSearchParams<{ edit?: string }>();
  const toggle = (id: SportId) =>
    set({ sports: sports.includes(id) ? sports.filter((s) => s !== id) : [...sports, id] });
  return (
    <Screen bg="bgp">
      <StepHeader n={2} skip={params.edit ? undefined : () => router.push("/ask-level")} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 24 }}
      >
        <H1>What do you play?</H1>
        <Sub style={{ marginTop: 4, marginBottom: 18 }}>
          Pick all that apply. These come first on Home.
        </Sub>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {SPORTS.map((s) => {
            const on = sports.includes(s.id);
            return (
              <Press
                key={s.id}
                label={s.name}
                onPress={() => toggle(s.id)}
                style={{
                  width: "48.5%",
                  height: 112,
                  borderRadius: 18,
                  padding: 14,
                  backgroundColor: on ? t.c.surface : t.c.surface2,
                  borderWidth: on ? 1.5 : 1,
                  borderColor: on ? t.c.red : t.c.line,
                  justifyContent: "space-between",
                }}
              >
                <Photo
                  source={SPORT_IMG[s.id]}
                  style={{ width: 62, height: 62 }}
                  contentFit="contain"
                />
                <T s={16} lh={20} w={700}>
                  {s.name}
                </T>
                <View style={{ position: "absolute", right: 12, top: 12 }}>
                  <Check on={on} />
                </View>
              </Press>
            );
          })}
        </View>
      </ScrollView>
      <Footer>
        <Btn
          label={params.edit ? "Save" : "Continue"}
          onPress={() => (params.edit ? goBack() : router.push("/ask-level"))}
        />
      </Footer>
    </Screen>
  );
}

export function AskLevel() {
  const { sports, levels, set } = useStore();
  const list = sports.length ? sports : (["cricket", "football"] as SportId[]);
  return (
    <Screen bg="bgp">
      <StepHeader n={3} skip={() => router.push("/ask-times")} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 24 }}
      >
        <H1>How do you play?</H1>
        <Sub style={{ marginTop: 4, marginBottom: 8 }}>
          We’ll suggest courts and nets that suit your game.
        </Sub>
        {list.map((id) => (
          <View key={id} style={{ paddingVertical: 14 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 }}>
              <Photo
                source={SPORT_IMG[id]}
                style={{ width: 34, height: 34 }}
                contentFit="contain"
              />
              <T s={18} lh={24} w={700}>
                {SPORTS.find((s) => s.id === id)?.name}
              </T>
            </View>
            <Seg
              items={["New to it", "For fun", "Competitive"]}
              at={levels[id] ?? 1}
              onPick={(i) => set({ levels: { ...levels, [id]: i } })}
            />
            <Divider style={{ marginTop: 14 }} />
          </View>
        ))}
      </ScrollView>
      <Footer>
        <Btn label="Continue" onPress={() => router.push("/ask-times")} />
      </Footer>
    </Screen>
  );
}

const TIMES: { title: string; sub: string; icon: IconName }[] = [
  { title: "Weekday mornings", sub: "6 to 9 AM", icon: "partly-sunny-outline" },
  { title: "Weekday evenings", sub: "5 to 9 PM", icon: "cloudy-night-outline" },
  { title: "Weekday nights", sub: "After 9 PM", icon: "moon-outline" },
  { title: "Weekend mornings", sub: "6 AM to 12 PM", icon: "partly-sunny-outline" },
  { title: "Weekend afternoons", sub: "12 to 5 PM", icon: "sunny-outline" },
  { title: "Weekend evenings", sub: "After 5 PM", icon: "cloudy-night-outline" },
];

export function AskTimes() {
  const t = useTheme();
  const { times, set } = useStore();
  return (
    <Screen bg="bgp">
      <StepHeader n={4} skip={() => router.push("/ask-place")} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 24 }}
      >
        <H1>When do you usually play?</H1>
        <Sub style={{ marginTop: 4, marginBottom: 18 }}>We’ll show you these times first.</Sub>
        <View style={{ gap: 10 }}>
          {TIMES.map((x, i) => {
            const on = times.includes(i);
            return (
              <Press
                key={x.title}
                label={x.title}
                onPress={() => set({ times: on ? times.filter((k) => k !== i) : [...times, i] })}
                style={{
                  minHeight: 64,
                  borderRadius: 16,
                  borderWidth: on ? 1.5 : 1,
                  borderColor: on ? t.c.red : t.c.line2,
                  paddingHorizontal: 16,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 14,
                }}
              >
                <Icon name={x.icon} size={24} c="ink" />
                <View style={{ flex: 1 }}>
                  <T s={16} lh={21} w={600}>
                    {x.title}
                  </T>
                  <T s={14} lh={18} c="sub">
                    {x.sub}
                  </T>
                </View>
                <Check on={on} />
              </Press>
            );
          })}
        </View>
      </ScrollView>
      <Footer>
        <Btn label="Continue" onPress={() => router.push("/ask-place")} />
      </Footer>
    </Screen>
  );
}

export function MapPins({
  dark,
  selected,
  onPick,
  dot = true,
  height = 560,
}: {
  dark: boolean;
  selected?: string;
  onPick?: (id: string) => void;
  dot?: boolean;
  height?: number;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        height,
        overflow: "hidden",
        backgroundColor: t.c.mapbg,
      }}
    >
      <Photo
        source={dark ? MAP.dark : MAP.light}
        style={{ position: "absolute", left: 0, top: -40, width: 390, height: 844 }}
        contentFit="cover"
      />
      {PRICE_PINS.map((p) => {
        const on = selected === p.id;
        return (
          <Press
            key={p.id}
            label={V[p.id].name}
            onPress={onPick ? () => onPick(p.id) : undefined}
            style={[
              {
                position: "absolute",
                left: p.x,
                top: p.y - 40,
                height: 36,
                paddingHorizontal: 12,
                borderRadius: 18,
                backgroundColor: on ? t.c.ink : t.c.surface,
                justifyContent: "center",
              },
              t.card,
            ]}
          >
            <T s={15} lh={20} w={700} c={on ? t.c.onink : t.c.ink}>
              {inr(V[p.id].base)}
            </T>
          </Press>
        );
      })}
      {dot ? (
        <View
          style={{
            position: "absolute",
            left: 170,
            top: 228,
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: "rgba(28,95,208,0.18)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              backgroundColor: "#1C7BF0",
              borderWidth: 3,
              borderColor: "#FFFFFF",
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

export function AskPlace() {
  const t = useTheme();
  const top = useTop();
  const bottom = useBottom();
  const { area } = useStore();
  const [chosen, setChosen] = useState(false);
  return (
    <Screen bg="bgp">
      <MapPins dark={t.name === "dark"} selected="bfa" height={560} />
      <View
        style={{
          paddingTop: top,
          paddingHorizontal: 16,
          flexDirection: "row",
          alignItems: "center",
          gap: 16,
        }}
      >
        <RoundBtn glass />
        <StepBars n={5} />
        <View style={{ width: 44 }} />
      </View>
      <View style={{ flex: 1 }} />
      <View
        style={{
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          backgroundColor: t.c.surface,
          paddingHorizontal: 16,
          paddingTop: 26,
          paddingBottom: bottom + 6,
        }}
      >
        <H1>Where do you play?</H1>
        <Sub style={{ marginTop: 4 }}>
          {chosen
            ? `${area}. You can change this on Home.`
            : "See turfs near you and how far each one is."}
        </Sub>
        <View style={{ marginTop: 20, gap: 8 }}>
          <Btn
            label={chosen ? "Start booking" : "Use my location"}
            onPress={() => (chosen ? router.push("/ask-notify") : setChosen(true))}
          />
          <Btn
            label={chosen ? "Change area" : "Choose an area"}
            kind="soft"
            h={54}
            onPress={() => {
              setChosen(true);
              router.push("/place");
            }}
          />
          <Btn
            label="Not now"
            kind="ghost"
            textStyle={{ color: t.c.sub }}
            onPress={() => router.push("/ask-notify")}
          />
        </View>
      </View>
    </Screen>
  );
}

export function Place() {
  const t = useTheme();
  const { area, set } = useStore();
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const k = q.trim().toLowerCase();
    return AREAS.map((g) => ({
      ...g,
      places: g.places.filter(
        (p) => !k || p.toLowerCase().includes(k) || g.city.toLowerCase().includes(k),
      ),
    })).filter((g) => g.places.length);
  }, [q]);
  const choose = (p: string) => {
    set({ area: p });
    goBack();
  };
  return (
    <Screen bg="bgp">
      <View
        style={{
          paddingTop: useTop(),
          paddingHorizontal: 16,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <RoundBtn icon="close" />
        <T s={17} lh={22} w={700} align="center" style={{ flex: 1, marginRight: 44 }}>
          Choose your area
        </T>
      </View>
      <View
        style={{
          marginHorizontal: 16,
          marginTop: 16,
          height: 50,
          borderRadius: 25,
          backgroundColor: t.c.fill,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 16,
          gap: 10,
        }}
      >
        <Icon name="search" size={19} c="sub" />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Area or city"
          placeholderTextColor={t.c.sub}
          style={{ flex: 1, fontFamily: family(500), fontSize: 17, color: t.c.ink }}
        />
      </View>
      <Press
        onPress={() => choose("Sector 43")}
        label="Use current location"
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
          paddingHorizontal: 16,
          paddingVertical: 12,
        }}
      >
        <Icon name="navigate" size={22} c="red" />
        <View>
          <T s={16} lh={21} w={600}>
            Use current location
          </T>
          <T s={14} lh={18} c="sub">
            Sector 43, Gurugram
          </T>
        </View>
      </Press>
      <View style={{ height: 8, backgroundColor: t.c.fill }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {groups.length === 0 ? (
          <Sub style={{ padding: 16 }}>We’re not there yet. Try a nearby area or another city.</Sub>
        ) : (
          groups.map((g) => (
            <View key={g.city} style={{ paddingHorizontal: 16, paddingTop: 18 }}>
              <T s={18} lh={24} w={700} style={{ marginBottom: 4 }}>
                {g.city}
              </T>
              {g.places.map((p) => (
                <Press
                  key={p}
                  onPress={() => choose(p)}
                  label={p}
                  style={{ height: 50, flexDirection: "row", alignItems: "center" }}
                >
                  <T s={16} lh={22} style={{ flex: 1 }}>
                    {p}
                  </T>
                  {p === area ? <Icon name="checkmark" size={18} c="red" /> : null}
                </Press>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

function Note({ time, title, text }: { time: string; title: string; text: string }) {
  return (
    <Glass radius={22} style={{ padding: 12, flexDirection: "row", gap: 10 }}>
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 9,
          backgroundColor: "#B5122B",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <T s={20} lh={22} w={800} c="#FFFFFF">
          Y
        </T>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <T s={15} lh={20} w={700}>
            {title}
          </T>
          <T s={13} lh={20} c="sub">
            {time}
          </T>
        </View>
        <T s={14} lh={19} c="ink2">
          {text}
        </T>
      </View>
    </Glass>
  );
}

export function AskNotify() {
  const t = useTheme();
  const top = useTop();
  return (
    <Screen bg="bgp">
      <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: top + 8 }}>
        <View
          style={{
            height: 384,
            borderRadius: 32,
            backgroundColor: t.c.fill,
            overflow: "hidden",
            paddingHorizontal: 10,
          }}
        >
          <T s={15} lh={20} w={600} c="sub" align="center" style={{ marginTop: 30 }}>
            Monday 7 December
          </T>
          <T s={76} lh={84} w={700} align="center" tab>
            5:00
          </T>
          <View style={{ gap: 8, marginTop: 12 }}>
            <Note
              time="now"
              title="Your game is in 2 hours"
              text="Backfoot Arena, Net 2 at 7 PM. Gate code 7K2M."
            />
            <Note
              time="2:26 PM"
              title="Arjun paid his share"
              text="₹305 is on its way back to you."
            />
            <Note
              time="2:12 PM"
              title="You’re booked"
              text="Tonight, 7 – 8 PM at Backfoot Arena."
            />
          </View>
        </View>
        <H1 style={{ marginTop: 28 }}>Know when it matters</H1>
        <Sub style={{ marginTop: 6 }}>
          We tell you when a booking is confirmed, two hours before you play, and when friends pay
          their share. Offers only if you ask for them.
        </Sub>
      </View>
      <Footer>
        <Btn label="Turn on notifications" onPress={() => router.replace("/home")} />
        <Btn label="Not now" kind="ghost" onPress={() => router.replace("/home")} />
      </Footer>
    </Screen>
  );
}

export function AddPhone() {
  const t = useTheme();
  const top = useTop();
  const { set } = useStore();
  const [n, setN] = useState("");
  const ready = n.length === 10;
  const shown = n.length > 5 ? n.slice(0, 5) + " " + n.slice(5) : n;
  return (
    <Screen bg="bgp">
      <View style={{ paddingTop: top, paddingHorizontal: 16 }}>
        <RoundBtn />
        <H1 style={{ marginTop: 20 }}>Your mobile number</H1>
        <Sub style={{ marginTop: 4 }}>
          The venue calls this number if anything changes with your booking. We don’t send texts.
        </Sub>
        <View
          style={{
            marginTop: 22,
            height: 56,
            borderWidth: 1.5,
            borderColor: t.c.ink,
            borderRadius: 16,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <T s={17} lh={22} w={600} style={{ paddingLeft: 16, paddingRight: 12 }}>
            +91
          </T>
          <View style={{ width: 1, height: 26, backgroundColor: t.c.line }} />
          <TextInput
            value={shown}
            onChangeText={(v) => setN(v.replace(/\D/g, "").slice(0, 10))}
            keyboardType="number-pad"
            placeholder="Mobile number"
            placeholderTextColor={t.c.sub}
            autoComplete="tel"
            style={{
              flex: 1,
              height: 52,
              paddingHorizontal: 14,
              fontFamily: family(600),
              fontSize: 17,
              color: t.c.ink,
            }}
          />
        </View>
        <View
          style={{
            marginTop: 14,
            padding: 16,
            borderRadius: 16,
            backgroundColor: t.c.fill,
            gap: 6,
          }}
        >
          <T s={15} lh={20} w={600}>
            Who sees it
          </T>
          <T s={14} lh={20} c="ink2">
            Only the venues you book with, and only for your bookings. You can change it any time in
            Edit profile.
          </T>
        </View>
        <Btn
          label="Save number"
          kind={ready ? "primary" : "off"}
          style={{ marginTop: 16 }}
          onPress={() => {
            set({ phone: n });
            goBack();
          }}
        />
      </View>
    </Screen>
  );
}
