import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, ScrollView, TextInput, View } from "react-native";

import { OFFERS, SPORTS, V, inr, type VenueId } from "@/data";
import { photo } from "@/data/images";
import { PAY_LABEL, initials, maskPhone, useStore } from "@/state/store";
import { family, useTheme, type ThemePref } from "@/theme";
import {
  Avatar,
  Btn,
  Card,
  Divider,
  Field,
  Footer,
  H1,
  H2,
  Header,
  Icon,
  IconTile,
  Photo,
  Pill,
  Press,
  Radio,
  Row,
  Screen,
  Sub,
  T,
  Toggle,
  VenueLine,
  goBack,
  useTop,
  type IconName,
} from "@/ui";
import { TabBar } from "@/ui/tabbar";

function Group({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          marginHorizontal: 16,
          marginBottom: 14,
          borderRadius: 22,
          backgroundColor: t.c.surface,
          overflow: "hidden",
          paddingVertical: 4,
        },
        t.card,
      ]}
    >
      {children}
    </View>
  );
}

export function Profile() {
  const t = useTheme();
  const top = useTop();
  const { name, phone, saved, sports, pay, themePref, area, language, set } = useStore();
  const names = sports.map((s) => SPORTS.find((x) => x.id === s)?.name ?? "");
  const joined = names.length
    ? [names[0], ...names.slice(1).map((n) => n.toLowerCase())].join(", ")
    : "Add";
  const sportsLabel = joined.length > 20 ? joined.slice(0, 19) + "…" : joined;
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ paddingTop: top + 8, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        <T s={34} lh={40} w={700} style={{ paddingHorizontal: 16, marginBottom: 14 }}>
          Profile
        </T>
        <Card
          onPress={() => router.push("/edit-profile")}
          style={{ flexDirection: "row", alignItems: "center", gap: 14 }}
        >
          <Avatar text={initials(name)} size={64} bg={t.c.ink} fg={t.c.onink} />
          <View style={{ flex: 1 }}>
            <T s={20} lh={26} w={700}>
              {name}
            </T>
            <T s={14} lh={19} c="sub">
              {maskPhone(phone)}
            </T>
            <T s={15} lh={20} w={600} c="redt">
              Edit profile
            </T>
          </View>
          <Icon name="chevron-forward" size={15} c="sub2" />
        </Card>
        <Card style={{ flexDirection: "row", paddingVertical: 14 }}>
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
              <T s={21} lh={27} w={700}>
                {n}
              </T>
              <T s={13} lh={17} c="sub">
                {l}
              </T>
            </View>
          ))}
        </Card>
        <Group>
          <Row
            icon="heart"
            tile="#E5484D"
            label="Saved venues"
            value={String(saved.length)}
            onPress={() => router.push("/saved")}
          />
          <Row
            icon="people"
            tile="#3E63DD"
            label="Players you invite"
            value="7"
            onPress={() => router.push("/players")}
          />
          <Row
            icon="football"
            tile="#11774A"
            label="Sports you play"
            value={sportsLabel}
            onPress={() => router.push({ pathname: "/ask-sports", params: { edit: "1" } })}
          />
        </Group>
        <Group>
          <Row
            icon="card"
            tile="#5B5BD6"
            label="Payment methods"
            value={PAY_LABEL[pay]}
            onPress={() => router.push("/payment-methods")}
          />
          <Row
            icon="refresh"
            tile="#E8590C"
            label="Refunds"
            onPress={() => router.push("/refunds")}
          />
          <Row
            icon="pricetag"
            tile="#D6409F"
            label="Offers"
            onPress={() => router.push("/offers")}
          />
        </Group>
        <Group>
          <Row
            icon="notifications"
            tile="#E5484D"
            label="Notifications"
            onPress={() => router.push("/alerts")}
          />
          <Row
            icon="contrast"
            tile="#5B5BD6"
            label="Appearance"
            value={themePref === "auto" ? "Automatic" : themePref === "dark" ? "Dark" : "Light"}
            onPress={() =>
              router.push({
                pathname: "/settings",
                params: { section: "appearance" },
              })
            }
          />
          <Row
            icon="navigate"
            tile="#0B84E8"
            label="Default location"
            value={area}
            onPress={() => router.push("/place")}
          />
          <Row
            icon="globe-outline"
            tile="#11774A"
            label="Language"
            value={language}
            onPress={() =>
              router.push({
                pathname: "/settings",
                params: { section: "language" },
              })
            }
          />
        </Group>
        <Group>
          <Row
            icon="business"
            tile="#687076"
            label="List your venue"
            sub="Take bookings for your turf or court"
            onPress={() => Linking.openURL("https://staging-app.yoorker.com")}
          />
          <Row icon="help" tile="#0B84E8" label="Help" onPress={() => router.push("/help")} />
          <Row
            icon="document-text"
            tile="#687076"
            label="Terms and privacy"
            onPress={() => Linking.openURL("https://yoorker.com")}
          />
        </Group>
        <Card
          onPress={() => {
            set({ email: "" });
            router.replace("/login");
          }}
          style={{ alignItems: "center", paddingVertical: 14 }}
        >
          <T s={16} lh={22} w={600} c="redt">
            Log out
          </T>
        </Card>
        <T s={13} lh={17} c="sub" align="center">
          Yoorker 1.0
        </T>
      </ScrollView>
      <TabBar at="profile" />
    </Screen>
  );
}

export function EditProfile() {
  const t = useTheme();
  const { name, phone, email, set } = useStore();
  const [nm, setNm] = useState(name);
  const [em, setEm] = useState(email);
  const [sure, setSure] = useState(false);
  const dirty = (nm.trim().length > 1 && nm.trim() !== name) || em !== email;
  return (
    <Screen>
      <Header title="Edit profile" />
      <ScrollView
        contentContainerStyle={{ paddingTop: 6, paddingBottom: 30 }}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={{ alignItems: "center", paddingVertical: 18 }}>
          <Avatar text={initials(nm)} size={92} bg={t.c.ink} fg={t.c.onink} />
          <T s={16} lh={22} w={600} style={{ marginTop: 12 }}>
            Add a photo
          </T>
        </Card>
        <Card style={{ gap: 6 }}>
          <T s={15} lh={20} w={600}>
            Name
          </T>
          <Field
            value={nm}
            onChangeText={(v) => setNm(v.slice(0, 40))}
            style={{ height: 54, fontFamily: family(500) }}
          />
          <T s={15} lh={20} w={600} style={{ marginTop: 12 }}>
            Mobile number
          </T>
          <View
            style={{
              height: 54,
              borderRadius: 14,
              backgroundColor: t.c.fill,
              flexDirection: "row",
              alignItems: "center",
              paddingLeft: 16,
              paddingRight: 6,
            }}
          >
            <T s={17} lh={22} w={500} style={{ flex: 1 }}>
              {maskPhone(phone)}
            </T>
            <Btn label="Change" kind="ghost" small onPress={() => router.push("/add-phone")} />
          </View>
          <T s={15} lh={20} w={600} style={{ marginTop: 12 }}>
            Email, for receipts
          </T>
          <Field
            value={em}
            onChangeText={setEm}
            placeholder="Add an email"
            keyboardType="email-address"
            autoCapitalize="none"
            style={{ height: 54, fontFamily: family(500) }}
          />
        </Card>
        <Press
          onPress={() => setSure(true)}
          label="Delete account"
          style={{
            marginHorizontal: 16,
            marginTop: 10,
            paddingVertical: 10,
            alignItems: "center",
          }}
        >
          <T s={16} lh={22} w={600} c="redt">
            Delete account
          </T>
        </Press>
      </ScrollView>
      <Footer>
        <Btn
          label="Save"
          kind={dirty ? "primary" : "off"}
          onPress={() => {
            set({ name: nm.trim(), email: em });
            goBack();
          }}
        />
      </Footer>
      {sure ? (
        <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}>
          <Press
            onPress={() => setSure(false)}
            style={{ flex: 1, backgroundColor: t.c.scrim }}
            label="Close"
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
                padding: 22,
                paddingBottom: 30,
                gap: 8,
              },
              t.lift,
            ]}
          >
            <T s={24} lh={30} w={700}>
              Delete your account?
            </T>
            <Sub>You’ll lose your bookings, saved venues and offers.</Sub>
            <Sub style={{ marginBottom: 10 }}>
              You have 3 upcoming bookings, and deleting won’t refund them. Cancel those first.
            </Sub>
            <Btn label="Delete account" onPress={() => router.replace("/splash")} />
            <Btn label="Keep my account" kind="ghost" onPress={() => setSure(false)} />
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

function Preview({
  kind,
  on,
  onPress,
  label,
}: {
  kind: ThemePref;
  on: boolean;
  onPress: () => void;
  label: string;
}) {
  const t = useTheme();
  const L = { bg: "#E9E9E5", card: "#FFFFFF", bar: "#2A2D33", line: "#D9DADC" };
  const D = { bg: "#1E1F23", card: "#0A0A0C", bar: "#E6E7EA", line: "#34363C" };
  const half = (p: typeof L) => (
    <View
      style={{
        flex: 1,
        backgroundColor: p.bg,
        paddingTop: 16,
        paddingHorizontal: 10,
      }}
    >
      <View
        style={{
          flex: 1,
          borderTopLeftRadius: 13,
          borderTopRightRadius: 13,
          backgroundColor: p.card,
          padding: 10,
        }}
      >
        <View
          style={{
            width: "62%",
            height: 8,
            borderRadius: 3,
            backgroundColor: p.bar,
          }}
        />
        <View
          style={{
            width: "86%",
            height: 6,
            borderRadius: 3,
            backgroundColor: p.line,
            marginTop: 6,
          }}
        />
        <View
          style={{
            width: "70%",
            height: 6,
            borderRadius: 3,
            backgroundColor: p.line,
            marginTop: 6,
          }}
        />
        <View
          style={{
            height: 22,
            borderRadius: 11,
            backgroundColor: "#B5122B",
            marginTop: 12,
          }}
        />
      </View>
    </View>
  );
  return (
    <Press onPress={onPress} label={label} style={{ flex: 1, alignItems: "center", gap: 8 }}>
      <View
        style={{
          width: "100%",
          height: 116,
          borderRadius: 16,
          overflow: "hidden",
          borderWidth: on ? 2.5 : 1,
          borderColor: on ? t.c.red : t.c.line2,
          flexDirection: "row",
        }}
      >
        {kind === "dark" ? half(D) : half(L)}
        {kind === "auto" ? (
          <View
            style={{
              position: "absolute",
              left: "50%",
              top: 0,
              bottom: 0,
              width: "50%",
              overflow: "hidden",
            }}
          >
            <View
              style={{
                position: "absolute",
                left: "-100%",
                top: 0,
                bottom: 0,
                width: "200%",
                flexDirection: "row",
              }}
            >
              {half(D)}
            </View>
          </View>
        ) : null}
      </View>
      <T s={15} lh={20} w={600}>
        {label}
      </T>
      <Radio on={on} />
    </Press>
  );
}

const TITLES: Record<string, string> = {
  appearance: "Appearance",
  notifications: "Notifications",
  language: "Language",
};

export function Settings() {
  const { themePref, notify, language, set } = useStore();
  const params = useLocalSearchParams<{ section?: string }>();
  const only = params.section && TITLES[params.section] ? params.section : null;
  const show = (k: string) => !only || only === k;
  const tog = (k: keyof typeof notify) => set({ notify: { ...notify, [k]: !notify[k] } });
  return (
    <Screen>
      <Header title={only ? TITLES[only] : "Settings"} />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 40 }}>
        {show("appearance") ? (
          <Card>
            {only ? null : <H2>Appearance</H2>}
            <View style={{ flexDirection: "row", gap: 12, marginTop: only ? 0 : 12 }}>
              <Preview
                kind="light"
                label="Light"
                on={themePref === "light"}
                onPress={() => set({ themePref: "light" })}
              />
              <Preview
                kind="dark"
                label="Dark"
                on={themePref === "dark"}
                onPress={() => set({ themePref: "dark" })}
              />
              <Preview
                kind="auto"
                label="Automatic"
                on={themePref === "auto"}
                onPress={() => set({ themePref: "auto" })}
              />
            </View>
            <T s={14} lh={19} c="sub" style={{ marginTop: 12 }}>
              Automatic follows your phone’s light and dark setting.
            </T>
          </Card>
        ) : null}
        {show("notifications") ? (
          <Card>
            {only ? null : <H2 style={{ marginBottom: 2 }}>Notifications</H2>}
            {(
              [
                ["updates", "Booking updates", "Confirmations, changes and refunds"],
                ["reminders", "Reminders", "Two hours before you play"],
                ["players", "Players", "When friends join or pay you"],
                ["offers", "Offers", "About twice a month"],
              ] as [keyof typeof notify, string, string][]
            ).map(([k, title, sub]) => (
              <View
                key={k}
                style={{ minHeight: 68, flexDirection: "row", alignItems: "center", gap: 14 }}
              >
                <View style={{ flex: 1 }}>
                  <T s={16} lh={22} w={600}>
                    {title}
                  </T>
                  <T s={14} lh={19} c="sub">
                    {sub}
                  </T>
                </View>
                <Toggle on={notify[k]} onPress={() => tog(k)} label={title} />
              </View>
            ))}
          </Card>
        ) : null}
        {show("language") ? (
          <Card>
            {only ? null : <H2 style={{ marginBottom: 4 }}>Language</H2>}
            {[
              ["English", ""],
              ["हिन्दी", "Hindi"],
              ["ਪੰਜਾਬੀ", "Punjabi"],
              ["ಕನ್ನಡ", "Kannada"],
            ].map(([native, en]) => {
              const label = en || native;
              return (
                <Press
                  key={label}
                  onPress={() => set({ language: label })}
                  label={label}
                  style={{ height: 54, flexDirection: "row", alignItems: "center" }}
                >
                  <T s={16} lh={22} w={600} style={{ flex: 1 }}>
                    {native}
                    {en ? (
                      <T s={16} lh={22} c="sub">
                        {"  "}
                        {en}
                      </T>
                    ) : null}
                  </T>
                  <Radio on={language === label} />
                </Press>
              );
            })}
          </Card>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const FAQ = [
  [
    "Can I cancel and get my money back?",
    "Yes, up to 4 hours before you play. You get back everything except the ₹20 booking fee, in 3 to 5 working days.",
  ],
  [
    "Can I change the time?",
    "Yes, for free up to 2 hours before you play. Open the booking and choose “Move to another time”.",
  ],
  [
    "I paid but there’s no booking",
    "If it isn’t in Bookings within 10 minutes, the payment failed and your bank returns the money in 3 to 5 working days.",
  ],
  [
    "The venue was closed or double-booked",
    "Call us from the gate. We’ll find you another slot nearby or refund all of it, fee included.",
  ],
  [
    "My code doesn’t work at the gate",
    "Read out the 4 letters and numbers under the QR code. The venue can find your booking with those.",
  ],
];

export function Help() {
  const { booking } = useStore();
  const [open, setOpen] = useState(0);
  const v = V[booking.id];
  return (
    <Screen>
      <Header title="Help" />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 40 }}>
        <Card>
          <H2 style={{ marginBottom: 12 }}>About this booking</H2>
          <VenueLine
            when="Today, 7:00 – 8:00 PM"
            id={v.name}
            place={`${v.unit}, ${v.area}`}
            img={photo(booking.id)}
            onPress={() => router.push("/booking")}
          />
        </Card>
        <Card style={{ paddingBottom: 6 }}>
          <H2 style={{ marginBottom: 4 }}>Common questions</H2>
          {FAQ.map(([q, a], i) => (
            <View key={q}>
              <Press
                onPress={() => setOpen(open === i ? -1 : i)}
                label={q}
                style={{
                  minHeight: 56,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <T s={16} lh={22} w={600} style={{ flex: 1 }}>
                  {q}
                </T>
                <Icon name={open === i ? "chevron-up" : "chevron-down"} size={16} c="sub" />
              </Press>
              {open === i ? (
                <T s={15} lh={23} c="ink2" style={{ paddingBottom: 14, paddingRight: 24 }}>
                  {a}
                </T>
              ) : null}
              {i < FAQ.length - 1 ? <Divider /> : null}
            </View>
          ))}
        </Card>
        <Card>
          <H2 style={{ marginBottom: 12 }}>Talk to us</H2>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Btn
              label="Chat"
              icon="chatbubble-ellipses-outline"
              kind="soft"
              h={46}
              style={{ flex: 1 }}
              onPress={() => Linking.openURL("https://wa.me/919876543210")}
            />
            <Btn
              label="Call"
              icon="call"
              kind="soft"
              h={46}
              style={{ flex: 1 }}
              onPress={() => Linking.openURL("tel:+919876543210")}
            />
          </View>
          <T s={14} lh={19} c="sub" style={{ marginTop: 12 }}>
            Every day, 6 AM to midnight
          </T>
        </Card>
      </ScrollView>
    </Screen>
  );
}

export function Saved() {
  const t = useTheme();
  const { saved, set } = useStore();
  return (
    <Screen bg="bgp">
      <Header title="Saved venues" />
      <ScrollView
        contentContainerStyle={{
          paddingTop: 6,
          paddingBottom: 40,
          paddingHorizontal: 16,
          gap: 22,
        }}
      >
        {saved.length === 0 ? (
          <View style={{ alignItems: "center", paddingTop: 120 }}>
            <Icon name="heart-outline" size={44} c="sub" />
            <H1 align="center" style={{ marginTop: 14 }}>
              No saved venues
            </H1>
            <Sub align="center" style={{ marginTop: 6 }}>
              Tap the heart on a venue to keep it here.
            </Sub>
            <Btn
              label="Find a turf"
              onPress={() => router.replace("/home")}
              style={{ marginTop: 20, paddingHorizontal: 30 }}
            />
          </View>
        ) : (
          saved.map((id) => (
            <Press
              key={id}
              onPress={() => router.push({ pathname: "/venue", params: { id } })}
              label={V[id].name}
            >
              <Photo source={photo(id)} radius={18} style={{ width: "100%", height: 190 }} />
              <Press
                onPress={() => set({ saved: saved.filter((x) => x !== id) })}
                label="Remove from saved"
                style={{
                  position: "absolute",
                  right: 10,
                  top: 10,
                  width: 40,
                  height: 40,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="heart" size={26} c="#FFFFFF" />
              </Press>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginTop: 10,
                }}
              >
                <T s={18} lh={24} w={700} style={{ flex: 1 }}>
                  {V[id].name}
                </T>
                <Icon name="star" size={13} c="ink" />
                <T s={14} lh={19} w={600} style={{ marginLeft: 3 }}>
                  {V[id].rating}
                </T>
              </View>
              <T s={15} lh={20} c="sub">
                {V[id].label} · {V[id].km} km
              </T>
              <T s={15} lh={20} w={600} style={{ color: t.c.ink }}>
                From {inr(V[id].base)} an hour
              </T>
            </Press>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

export function Offers() {
  const t = useTheme();
  const [copied, setCopied] = useState("");
  return (
    <Screen>
      <Header title="Offers" />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 40 }}>
        <Card style={{ gap: 10 }}>
          {OFFERS.map((o) => (
            <View
              key={o.code}
              style={{
                padding: 16,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: t.c.line,
              }}
            >
              <T s={19} lh={25} w={700}>
                {o.title}
              </T>
              <T s={15} lh={20} c="sub">
                {o.text}
              </T>
              <T s={14} lh={19} c="sub">
                {o.until}
              </T>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginTop: 14,
                }}
              >
                <View
                  style={{
                    height: 38,
                    paddingHorizontal: 12,
                    borderRadius: 8,
                    borderWidth: 1.5,
                    borderStyle: "dashed",
                    borderColor: t.c.line2,
                    justifyContent: "center",
                  }}
                >
                  <T s={15} lh={20} w={700} style={{ letterSpacing: 1 }}>
                    {o.code}
                  </T>
                </View>
                <View style={{ flex: 1 }} />
                <Btn
                  label={copied === o.code ? "Copied" : "Copy"}
                  kind="soft"
                  small
                  onPress={async () => {
                    await Clipboard.setStringAsync(o.code);
                    setCopied(o.code);
                  }}
                />
              </View>
            </View>
          ))}
        </Card>
        <T s={15} lh={21} c="sub" style={{ marginHorizontal: 16 }}>
          Apply a code on the review page, before you pay. One code a booking.
        </T>
      </ScrollView>
    </Screen>
  );
}

type Alert = {
  k: string;
  icon?: IconName;
  img?: VenueId;
  title: string;
  text: string;
  time: string;
  go: () => void;
};

export function Alerts() {
  const t = useTheme();
  const { unread, set } = useStore();
  const today: Alert[] = [
    {
      k: "a",
      icon: "people-outline",
      title: "Arjun paid you ₹305",
      text: "For tonight at Backfoot Arena. Dev and Nikhil still owe you.",
      time: "2:26 PM",
      go: () => router.push("/invite"),
    },
    {
      k: "b",
      img: "bfa",
      title: "You’re booked at Backfoot Arena",
      text: "Tonight, 7:00 – 8:00 PM, Net 2. Your gate code is ready.",
      time: "2:12 PM",
      go: () => router.push("/booking"),
    },
    {
      k: "c",
      img: "kbt",
      title: "How was Kickback Turf?",
      text: "Rate Saturday’s game to help other players.",
      time: "11:00 AM",
      go: () => router.push("/rate"),
    },
  ];
  const earlier: Alert[] = [
    {
      k: "d",
      icon: "pricetag-outline",
      title: "20% off, up to ₹150",
      text: "Use TURF20 on your next booking.",
      time: "Fri 4 Dec",
      go: () => router.push("/offers"),
    },
    {
      k: "e",
      icon: "refresh",
      title: "Your ₹1,480 refund has arrived",
      text: "Skyline Five, cancelled on 27 Nov.",
      time: "Wed 2 Dec",
      go: () => router.push("/refunds"),
    },
  ];
  const row = (a: Alert) => (
    <Press
      key={a.k}
      onPress={() => {
        set({ unread: unread.filter((x) => x !== a.k) });
        a.go();
      }}
      label={a.title}
      style={{
        flexDirection: "row",
        gap: 14,
        paddingHorizontal: 16,
        paddingVertical: 12,
      }}
    >
      {a.img ? (
        <Photo source={photo(a.img)} radius={12} style={{ width: 52, height: 52 }} />
      ) : (
        <IconTile name={a.icon ?? "notifications-outline"} size={52} r={12} />
      )}
      <View style={{ flex: 1 }}>
        <T s={16} lh={21} w={700}>
          {a.title}
        </T>
        <T s={15} lh={20} c="sub">
          {a.text}
        </T>
        <T s={14} lh={19} c="sub">
          {a.time}
        </T>
      </View>
      {unread.includes(a.k) ? (
        <View
          style={{
            width: 9,
            height: 9,
            borderRadius: 5,
            backgroundColor: t.c.red,
            marginTop: 6,
          }}
        />
      ) : (
        <View style={{ width: 9 }} />
      )}
    </Press>
  );
  return (
    <Screen bg="bgp">
      <Header
        title="Notifications"
        right={
          <Press onPress={() => set({ unread: [] })} label="Mark all read">
            <T s={15} lh={20} w={600}>
              Mark all read
            </T>
          </Press>
        }
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <H2 style={{ marginHorizontal: 16, marginTop: 6, marginBottom: 2 }}>Today</H2>
        {today.map(row)}
        <H2 style={{ marginHorizontal: 16, marginTop: 14, marginBottom: 2 }}>Earlier</H2>
        {earlier.map(row)}
      </ScrollView>
    </Screen>
  );
}

export function PaymentMethods() {
  const t = useTheme();
  const [d, setD] = useState(0);
  const [card, setCard] = useState(true);
  const upi = [
    ["UPI", "kabir@upi", "Saved UPI ID"],
    ["G", "Google Pay", "On this phone"],
    ["Pe", "PhonePe", "On this phone"],
  ];
  return (
    <Screen>
      <Header title="Payment methods" />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 40 }}>
        <T
          s={14}
          lh={19}
          w={600}
          c="sub"
          style={{ marginHorizontal: 16, marginTop: 6, marginBottom: 8 }}
        >
          UPI
        </T>
        <Group>
          {upi.map(([tile, name, sub], i) => (
            <Press
              key={name}
              onPress={() => setD(i)}
              label={name}
              style={{
                minHeight: 64,
                paddingHorizontal: 16,
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
                borderBottomWidth: 1,
                borderBottomColor: t.c.line,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: t.c.fill2,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <T s={13} lh={17} w={800}>
                  {tile}
                </T>
              </View>
              <View style={{ flex: 1 }}>
                <T s={16} lh={22} w={600}>
                  {name}
                </T>
                <T s={14} lh={19} c="sub">
                  {sub}
                </T>
              </View>
              {d === i ? (
                <Pill
                  text="Default"
                  bg={t.c.greent}
                  fg={t.c.green}
                  style={{ alignSelf: "center" }}
                />
              ) : null}
            </Press>
          ))}
          <Press
            label="Add a UPI ID"
            style={{
              minHeight: 56,
              paddingHorizontal: 16,
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
            }}
          >
            <View style={{ width: 36, alignItems: "center" }}>
              <Icon name="add" size={24} c="redt" />
            </View>
            <T s={16} lh={22} w={600} c="redt">
              Add a UPI ID
            </T>
          </Press>
        </Group>
        <T s={13} lh={18} c="sub" style={{ marginHorizontal: 16, marginTop: -6, marginBottom: 18 }}>
          Tap one to make it your default. UPI apps on this phone show up on their own.
        </T>
        <T s={14} lh={19} w={600} c="sub" style={{ marginHorizontal: 16, marginBottom: 8 }}>
          Cards
        </T>
        <Group>
          {card ? (
            <View
              style={{
                minHeight: 64,
                paddingHorizontal: 16,
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
                borderBottomWidth: 1,
                borderBottomColor: t.c.line,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: "#1C5FD0",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <T s={11} lh={15} w={800} c="#FFFFFF">
                  VISA
                </T>
              </View>
              <View style={{ flex: 1 }}>
                <T s={16} lh={22} w={600}>
                  Visa •••• 4242
                </T>
                <T s={14} lh={19} c="sub">
                  Expires 08/29
                </T>
              </View>
              <Btn label="Remove" kind="soft" small h={36} onPress={() => setCard(false)} />
            </View>
          ) : null}
          <Press
            label="Add a card"
            style={{
              minHeight: 56,
              paddingHorizontal: 16,
              flexDirection: "row",
              alignItems: "center",
              gap: 14,
            }}
          >
            <View style={{ width: 36, alignItems: "center" }}>
              <Icon name="add" size={24} c="redt" />
            </View>
            <T s={16} lh={22} w={600} c="redt">
              Add a card
            </T>
          </Press>
        </Group>
        <T s={13} lh={18} c="sub" style={{ marginHorizontal: 16 }}>
          Cards are saved by Razorpay, our payment partner. Yoorker never sees your full card
          number.
        </T>
      </ScrollView>
    </Screen>
  );
}

const PLAYERS = [
  ["AM", "#3E63DD", "Arjun Mehta", "12 games together · Sat 5 Dec"],
  ["DS", "#8F5600", "Dev Sharma", "9 games together · Sat 5 Dec"],
  ["NR", "#11774A", "Nikhil Rao", "7 games together · Sun 29 Nov"],
  ["RG", "#5B5BD6", "Rohan Gupta", "5 games together · Fri 20 Nov"],
  ["SK", "#1C5FD0", "Sameer Khan", "4 games together · Sat 14 Nov"],
  ["IV", "#687076", "Ishaan Verma", "2 games together · Sun 8 Nov"],
  ["AJ", "#A30F28", "Aditya Joshi", "1 game together · Sat 31 Oct"],
];

export function Players() {
  const t = useTheme();
  const [q, setQ] = useState("");
  const [gone, setGone] = useState<string[]>([]);
  const rows = PLAYERS.filter(
    (p) => !gone.includes(p[2]) && p[2].toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <Screen>
      <Header title="Players you invite" />
      <ScrollView
        contentContainerStyle={{ paddingTop: 6, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={{
            marginHorizontal: 16,
            marginBottom: 12,
            height: 44,
            borderRadius: 14,
            backgroundColor: t.c.fill,
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 14,
            gap: 8,
          }}
        >
          <Icon name="search" size={17} c="sub" />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search players"
            placeholderTextColor={t.c.sub}
            style={{
              flex: 1,
              fontFamily: family(500),
              fontSize: 16,
              color: t.c.ink,
            }}
          />
        </View>
        <Group>
          {rows.length === 0 ? (
            <T s={15} lh={21} c="sub" align="center" style={{ padding: 20 }}>
              Nobody by that name yet.
            </T>
          ) : (
            rows.map(([ini, tint, name, line], i) => (
              <View
                key={name}
                style={{
                  minHeight: 64,
                  paddingLeft: 16,
                  paddingRight: 8,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  borderBottomWidth: i < rows.length - 1 ? 1 : 0,
                  borderBottomColor: t.c.line,
                }}
              >
                <Avatar text={ini} size={40} bg={tint} />
                <View style={{ flex: 1 }}>
                  <T s={16} lh={22} w={600}>
                    {name}
                  </T>
                  <T s={14} lh={19} c="sub">
                    {line}
                  </T>
                </View>
                <Btn
                  label="Remove"
                  kind="ghost"
                  small
                  h={36}
                  textStyle={{ color: t.c.sub, fontSize: 14 }}
                  onPress={() => setGone([...gone, name])}
                />
              </View>
            ))
          )}
        </Group>
        <T s={13} lh={18} c="sub" style={{ marginHorizontal: 16 }}>
          People land here when they join a game you invited them to. They show up first when you
          split your next booking.
        </T>
      </ScrollView>
    </Screen>
  );
}
