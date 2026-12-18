import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Linking, ScrollView, Text, View, type TextStyle } from "react-native";
import { SvgXml } from "react-native-svg";

import { SPORTS } from "@/data";
import { PAY_LABEL, initials, useStore } from "@/state/store";
import { useTheme } from "@/theme";
import { Press, Screen, useTop } from "@/ui";
import { TabBar } from "@/ui/tabbar";

import { ICONS_B } from "./profile-b-icons";

type Weight = 400 | 500 | 600 | 700;

function A({
  children,
  s,
  lh,
  w = 400,
  c,
  style,
}: {
  children: React.ReactNode;
  s: number;
  lh: number;
  w?: Weight;
  c: string;
  style?: TextStyle;
}) {
  return (
    <Text
      allowFontScaling={false}
      style={[{ fontFamily: `Anek-${w}`, fontSize: s, lineHeight: lh, color: c }, style]}
    >
      {children}
    </Text>
  );
}

function Glyph({ name, size, color }: { name: keyof typeof ICONS_B; size: number; color: string }) {
  return <SvgXml xml={ICONS_B[name]} width={size} height={size} color={color} />;
}

function Line({
  icon,
  label,
  sub,
  value,
  onPress,
}: {
  icon: keyof typeof ICONS_B;
  label: string;
  sub?: string;
  value?: string;
  onPress: () => void;
}) {
  const { c } = useTheme();
  return (
    <Press
      onPress={onPress}
      label={label}
      style={{
        minHeight: 54,
        paddingHorizontal: 16,
        paddingVertical: 6,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
      }}
    >
      <Glyph name={icon} size={23} color={c.ink} />
      <View style={{ flex: 1, paddingTop: 2 }}>
        <A s={16} lh={22} w={500} c={c.ink}>
          {label}
        </A>
        {sub ? (
          <A s={14} lh={18} c={c.sub}>
            {sub}
          </A>
        ) : null}
      </View>
      {value ? (
        <A s={15} lh={20} c={c.sub} style={{ paddingTop: 2 }}>
          {value}
        </A>
      ) : null}
      <Glyph name="chevron" size={15} color={c.sub2} />
    </Press>
  );
}

function Gap() {
  const { c } = useTheme();
  return <View style={{ height: 8, marginVertical: 8, backgroundColor: c.fill }} />;
}

export function ProfileB() {
  const t = useTheme();
  const top = useTop();
  const { name, saved, sports, pay, area, language, themePref, set } = useStore();
  const names = sports.map((s) => SPORTS.find((x) => x.id === s)?.name ?? "");
  const joined = names.length
    ? [names[0], ...names.slice(1).map((n) => n.toLowerCase())].join(", ")
    : "Add";
  const sportsLabel = joined.length > 20 ? joined.slice(0, 19) + "…" : joined;
  return (
    <Screen bg="bgp">
      <ScrollView
        contentContainerStyle={{ paddingTop: top + 16, paddingBottom: 112 }}
        showsVerticalScrollIndicator={false}
      >
        <A s={33} lh={40} w={700} c={t.c.ink} style={{ paddingHorizontal: 16 }}>
          Profile
        </A>
        <Press
          onPress={() => router.push("/edit-profile")}
          label="Edit profile"
          style={{
            marginTop: 10,
            paddingHorizontal: 16,
            paddingVertical: 8,
            flexDirection: "row",
            alignItems: "center",
            gap: 14,
          }}
        >
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: t.c.ink,
              alignItems: "center",
              justifyContent: "center",
              paddingTop: 3,
            }}
          >
            <A s={21} lh={24} w={600} c={t.c.onink}>
              {initials(name)}
            </A>
          </View>
          <View style={{ flex: 1 }}>
            <A s={19} lh={25} w={700} c={t.c.ink}>
              {name}
            </A>
            <A s={15} lh={20} c={t.c.sub}>
              Edit profile
            </A>
          </View>
          <Glyph name="chevron" size={15} color={t.c.sub2} />
        </Press>
        <View
          style={{
            marginTop: 8,
            marginHorizontal: 16,
            paddingVertical: 12,
            flexDirection: "row",
            borderTopWidth: 1,
            borderTopColor: t.c.line,
          }}
        >
          {[
            ["24", "games played"],
            ["31 h", "on court"],
            ["6", "venues"],
          ].map(([n, l], i) => (
            <View
              key={l}
              style={{
                flex: 1,
                alignItems: "center",
                borderLeftWidth: i ? 1 : 0,
                borderLeftColor: t.c.line,
              }}
            >
              <A s={22} lh={28} w={700} c={t.c.ink}>
                {n}
              </A>
              <A s={14} lh={18} c={t.c.sub}>
                {l}
              </A>
            </View>
          ))}
        </View>
        <Gap />
        <Line
          icon="saved"
          label="Saved venues"
          value={String(saved.length)}
          onPress={() => router.push("/saved")}
        />
        <Line
          icon="players"
          label="Players you invite"
          value="7"
          onPress={() => router.push("/players")}
        />
        <Line
          icon="sports"
          label="Sports you play"
          value={sportsLabel}
          onPress={() => router.push({ pathname: "/ask-sports", params: { edit: "1" } })}
        />
        <Gap />
        <Line
          icon="card"
          label="Payment methods"
          value={PAY_LABEL[pay]}
          onPress={() => router.push("/payment-methods")}
        />
        <Line icon="refund" label="Refunds" onPress={() => router.push("/refunds")} />
        <Line icon="offers" label="Offers" onPress={() => router.push("/offers")} />
        <Gap />
        <Line
          icon="bell"
          label="Notifications"
          onPress={() =>
            router.push({ pathname: "/settings", params: { section: "notifications" } })
          }
        />
        <Line
          icon="appearance"
          label="Appearance"
          value={themePref === "auto" ? "Automatic" : themePref === "dark" ? "Dark" : "Light"}
          onPress={() => router.push({ pathname: "/settings", params: { section: "appearance" } })}
        />
        <Line
          icon="location"
          label="Default location"
          value={area}
          onPress={() => router.push("/place")}
        />
        <Line
          icon="globe"
          label="Language"
          value={language}
          onPress={() => router.push({ pathname: "/settings", params: { section: "language" } })}
        />
        <Gap />
        <Line
          icon="venue"
          label="List your venue"
          sub="Take bookings for your turf or court"
          onPress={() => Linking.openURL("https://staging-app.yoorker.com")}
        />
        <Line icon="help" label="Help" onPress={() => router.push("/help")} />
        <Line
          icon="terms"
          label="Terms and privacy"
          onPress={() => Linking.openURL("https://yoorker.com")}
        />
        <Gap />
        <Press
          onPress={() => {
            set({ email: "" });
            router.replace("/login");
          }}
          label="Log out"
          style={{
            minHeight: 54,
            paddingHorizontal: 16,
            paddingTop: 2,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <A s={16} lh={22} w={600} c={t.c.redt}>
            Log out
          </A>
        </Press>
      </ScrollView>
      <LinearGradient
        pointerEvents="none"
        colors={[t.c.bgp, t.c.bgp, t.name === "dark" ? "rgba(10,10,12,0)" : "rgba(255,255,255,0)"]}
        locations={[0, 0.7, 1]}
        style={{ position: "absolute", left: 0, right: 0, top: 0, height: top + 10 }}
      />
      <TabBar at="profile" />
    </Screen>
  );
}
