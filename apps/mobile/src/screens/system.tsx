import { router } from "expo-router";
import { useState } from "react";
import { Linking, ScrollView, View } from "react-native";

import { useStore } from "@/state/store";
import { useTheme } from "@/theme";
import {
  Btn,
  Footer,
  H1,
  Icon,
  Inset,
  Press,
  QR,
  Screen,
  Sub,
  T,
  goBack,
  useBottom,
  useTop,
} from "@/ui";

import { Venue } from "./venue";

export function Offline() {
  const top = useTop();
  return (
    <Screen bg="bgp">
      <ScrollView
        contentContainerStyle={{
          paddingTop: top + 80,
          paddingHorizontal: 16,
          alignItems: "center",
          gap: 16,
        }}
      >
        <Icon name="cloud-offline-outline" size={58} c="ink" />
        <T s={30} lh={36} w={700} align="center">
          You’re offline
        </T>
        <Sub align="center" style={{ marginTop: -10 }}>
          You can’t book until you’re connected.
        </Sub>
        <Btn label="Try again" onPress={goBack} style={{ paddingHorizontal: 30 }} />
        <Inset style={{ alignSelf: "stretch", padding: 18, marginTop: 20 }}>
          <T s={18} lh={24} w={700} style={{ marginBottom: 14 }}>
            Tonight’s gate code still works
          </T>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
            <QR value="YOORKER-7K2M" size={100} />
            <View>
              <T s={28} lh={34} w={700}>
                7K2M
              </T>
              <T s={15} lh={20} w={700}>
                7:00 – 8:00 PM
              </T>
              <T s={14} lh={19} c="sub">
                Backfoot Arena
              </T>
              <T s={14} lh={19} c="sub">
                Net 2, Sector 43
              </T>
            </View>
          </View>
        </Inset>
      </ScrollView>
    </Screen>
  );
}

export function UpdateRequired() {
  const t = useTheme();
  return (
    <Screen bg="bgp">
      <ScrollView
        contentContainerStyle={{ paddingTop: 150, paddingHorizontal: 24, alignItems: "center" }}
      >
        <View
          style={[
            {
              width: 96,
              height: 96,
              borderRadius: 24,
              backgroundColor: "#B5122B",
              alignItems: "center",
              justifyContent: "center",
            },
            t.lift,
          ]}
        >
          <T s={56} lh={60} w={800} c="#FFFFFF">
            Y
          </T>
        </View>
        <H1 align="center" style={{ marginTop: 28 }}>
          Update Yoorker to keep booking
        </H1>
        <T s={16} lh={23} c="sub" align="center" style={{ marginTop: 8, maxWidth: 320 }}>
          This version can’t make new bookings any more. The update takes about a minute.
        </T>
        <Inset
          style={{
            alignSelf: "stretch",
            marginTop: 26,
            paddingHorizontal: 16,
            paddingVertical: 14,
            gap: 10,
          }}
        >
          <T s={14} lh={19} w={600} c="sub">
            Still works while you update
          </T>
          {["Your bookings and gate codes", "Refunds already on the way"].map((x) => (
            <View key={x} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Icon name="checkmark-circle" size={18} c="green" />
              <T s={15} lh={21}>
                {x}
              </T>
            </View>
          ))}
        </Inset>
      </ScrollView>
      <Footer>
        <Btn
          label="Update on the App Store"
          onPress={() => Linking.openURL("https://apps.apple.com")}
        />
        <T s={13} lh={18} c="sub" align="center" style={{ marginTop: 6 }}>
          You have 1.0. The latest is 1.4.
        </T>
      </Footer>
    </Screen>
  );
}

export function ServerError() {
  const t = useTheme();
  const [busy, setBusy] = useState(false);
  return (
    <Screen bg="bgp">
      <ScrollView
        contentContainerStyle={{
          paddingTop: 150,
          paddingHorizontal: 16,
          alignItems: "center",
          gap: 28,
        }}
      >
        <View style={{ alignItems: "center" }}>
          <Icon name="alert-circle" size={64} c="sub2" />
          <H1 align="center" style={{ marginTop: 20 }}>
            Something went wrong on our side
          </H1>
          <T s={16} lh={23} c="sub" align="center" style={{ marginTop: 6, maxWidth: 320 }}>
            It isn’t your connection. Your bookings and payments are safe. Try again in a minute.
          </T>
        </View>
        <Inset
          style={{
            alignSelf: "stretch",
            flexDirection: "row",
            alignItems: "center",
            gap: 14,
            paddingHorizontal: 16,
            paddingVertical: 14,
          }}
        >
          <View
            style={{
              paddingHorizontal: 12,
              paddingTop: 8,
              paddingBottom: 6,
              borderRadius: 12,
              backgroundColor: t.c.fill,
            }}
          >
            <T s={22} lh={26} w={700} tab style={{ letterSpacing: 1.7 }}>
              7K2M
            </T>
          </View>
          <View style={{ flex: 1 }}>
            <T s={15} lh={20} w={700}>
              Tonight’s gate code still works
            </T>
            <T s={14} lh={19} c="sub">
              7 – 8 PM · Backfoot Arena, Net 2
            </T>
          </View>
        </Inset>
      </ScrollView>
      <Footer>
        <Btn
          label={busy ? "Trying…" : "Try again"}
          onPress={() => {
            setBusy(true);
            setTimeout(() => setBusy(false), 1200);
          }}
        />
        <Btn label="Get help" kind="ghost" onPress={() => router.push("/help")} />
        <T s={13} lh={18} c="sub" align="center">
          Error ref 7F3A-21
        </T>
      </Footer>
    </Screen>
  );
}

export function SignIn() {
  const t = useTheme();
  const bottom = useBottom();
  return (
    <View style={{ flex: 1 }}>
      <View pointerEvents="none" style={{ flex: 1 }}>
        <Venue />
      </View>
      <Press
        onPress={goBack}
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
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          backgroundColor: t.c.surface,
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: bottom + 6,
          gap: 8,
        }}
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
        <T s={24} lh={30} w={700} style={{ marginTop: 10 }}>
          Sign in to book
        </T>
        <Sub style={{ marginBottom: 10 }}>
          So the venue knows who’s coming, and your gate code waits for you in Bookings.
        </Sub>
        <Btn
          label="Continue with Apple"
          icon="logo-apple"
          kind="ink"
          onPress={() => router.replace("/ask-name")}
        />
        <Btn
          label="Continue with Google"
          icon="logo-google"
          kind="soft"
          onPress={() => router.replace("/ask-name")}
        />
        <Btn
          label="Continue with email"
          icon="mail-outline"
          kind="soft"
          onPress={() => router.replace("/login")}
        />
        <Btn label="Not now" kind="ghost" onPress={goBack} />
        <T s={14} lh={20} c="sub" align="center">
          Nothing is held or charged until you pay.
        </T>
      </View>
    </View>
  );
}

type Item = { route: string; title: string; params?: Record<string, string> };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "Main tabs",
    items: [
      { route: "/home", title: "Home" },
      { route: "/book", title: "Tap a slot, confirm", params: { id: "bfa", day: "0", at: "1140" } },
      { route: "/nearby", title: "Nearby" },
      { route: "/bookings", title: "Bookings" },
      { route: "/profile", title: "Profile" },
      { route: "/profile-b", title: "Profile, version B" },
      { route: "/search", title: "Search" },
    ],
  },
  {
    title: "Sign in and first-time setup",
    items: [
      { route: "/splash", title: "Splash" },
      { route: "/login", title: "Log in" },
      { route: "/code", title: "Enter the code" },
      { route: "/ask-name", title: "Your name" },
      { route: "/ask-sports", title: "What you play" },
      { route: "/ask-level", title: "How you play" },
      { route: "/ask-times", title: "When you play" },
      { route: "/ask-place", title: "Where you play" },
      { route: "/place", title: "Choose your area" },
      { route: "/ask-notify", title: "Turn on notifications" },
      { route: "/add-phone", title: "Add mobile number" },
      { route: "/sign-in", title: "Sign in to book" },
    ],
  },
  {
    title: "Venue and booking",
    items: [
      { route: "/venue", title: "Venue", params: { id: "bfa" } },
      { route: "/venue-more", title: "Venue, scrolled down", params: { id: "bfa" } },
      { route: "/reviews", title: "Reviews", params: { id: "bfa" } },
      { route: "/venue-rules", title: "Rules and cancellation", params: { id: "bfa" } },
      { route: "/slots", title: "Pick a time", params: { id: "bfa" } },
      { route: "/no-times", title: "No times left today" },
      { route: "/review", title: "Review booking" },
      { route: "/payment", title: "Pay with" },
      { route: "/pending", title: "Waiting for payment" },
      { route: "/failed", title: "Payment failed" },
      { route: "/late-paid", title: "Payment came in late" },
      { route: "/booked", title: "Booking confirmed" },
    ],
  },
  {
    title: "Your bookings",
    items: [
      { route: "/booking", title: "Your booking" },
      {
        route: "/past-booking",
        title: "Past booking: played",
        params: { state: "played", id: "kbt" },
      },
      {
        route: "/past-booking",
        title: "Past booking: no-show",
        params: { state: "noshow", id: "bfa" },
      },
      {
        route: "/past-booking",
        title: "Past booking: cancelled",
        params: { state: "cancelled", id: "sky" },
      },
      { route: "/venue-cancelled", title: "Venue cancelled your game" },
      { route: "/cancel", title: "Cancel booking" },
      { route: "/refund", title: "Refund" },
      { route: "/invite", title: "Players and cost" },
      { route: "/join-share", title: "Pay your share" },
      { route: "/rate", title: "Rate venue" },
    ],
  },
  {
    title: "Finding a turf",
    items: [
      { route: "/filters", title: "Filters" },
      { route: "/saved", title: "Saved venues" },
      { route: "/offers", title: "Offers" },
      { route: "/alerts", title: "Notifications" },
    ],
  },
  {
    title: "Account and help",
    items: [
      { route: "/settings", title: "Settings and appearance" },
      { route: "/edit-profile", title: "Edit profile" },
      { route: "/help", title: "Help" },
      { route: "/payment-methods", title: "Payment methods" },
      { route: "/refunds", title: "Refunds" },
      { route: "/players", title: "Players you invite" },
    ],
  },
  {
    title: "When something’s missing",
    items: [
      { route: "/no-bookings", title: "No bookings" },
      { route: "/location-off", title: "Location off" },
      { route: "/slot-taken", title: "Slot just taken", params: { id: "bfa" } },
      { route: "/offline", title: "No internet" },
      { route: "/update-required", title: "Update required" },
      { route: "/server-error", title: "Something went wrong" },
    ],
  },
];

export function Gallery() {
  const t = useTheme();
  const top = useTop();
  const { themePref, profileDesign, set } = useStore();
  const count = GROUPS.reduce((n, g) => n + g.items.length, 0);
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: top + 8, paddingBottom: 60 }}>
        <View style={{ paddingHorizontal: 16 }}>
          <T
            s={13}
            lh={17}
            w={600}
            c="redt"
            style={{ textTransform: "uppercase", letterSpacing: 0.6 }}
          >
            Yoorker preview
          </T>
          <T s={30} lh={36} w={700}>
            All {count} screens
          </T>
          <Sub style={{ marginTop: 4 }}>
            Tap a screen to open it, or start the app from the splash screen. Sample data only;
            nothing is booked or charged.
          </Sub>
        </View>
        <Press
          onPress={() => router.push("/v2")}
          label="Open the new design"
          style={{
            marginHorizontal: 16,
            marginTop: 16,
            height: 56,
            borderRadius: 16,
            backgroundColor: "#0a6b45",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 18,
          }}
        >
          <T s={16} lh={22} w={700} c="#ffffff">
            Open the new design (v2)
          </T>
          <T s={20} lh={22} w={700} c="#ffffff">
            →
          </T>
        </Press>
        <View style={{ flexDirection: "row", gap: 8, marginHorizontal: 16, marginTop: 16 }}>
          {(["light", "dark", "auto"] as const).map((k) => (
            <Press
              key={k}
              onPress={() => set({ themePref: k })}
              label={k}
              style={{
                flex: 1,
                height: 44,
                borderRadius: 22,
                backgroundColor: themePref === k ? t.c.ink : t.c.fill,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <T s={15} lh={20} w={600} c={themePref === k ? t.c.onink : t.c.ink}>
                {k === "auto" ? "Automatic" : k === "dark" ? "Dark" : "Light"}
              </T>
            </Press>
          ))}
        </View>
        <T
          s={14}
          lh={19}
          w={600}
          c="sub"
          style={{ marginHorizontal: 16, marginTop: 16, marginBottom: 8 }}
        >
          Profile tab opens
        </T>
        <View style={{ flexDirection: "row", gap: 8, marginHorizontal: 16 }}>
          {(
            [
              ["a", "Current design"],
              ["b", "Version B"],
            ] as const
          ).map(([k, label]) => (
            <Press
              key={k}
              onPress={() => set({ profileDesign: k })}
              label={label}
              style={{
                flex: 1,
                height: 44,
                borderRadius: 22,
                backgroundColor: profileDesign === k ? t.c.ink : t.c.fill,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <T s={15} lh={20} w={600} c={profileDesign === k ? t.c.onink : t.c.ink}>
                {label}
              </T>
            </Press>
          ))}
        </View>
        <Btn
          label="Start the app"
          onPress={() => router.push("/splash")}
          style={{ marginHorizontal: 16, marginTop: 16 }}
        />
        {GROUPS.map((g) => (
          <View key={g.title} style={{ marginTop: 26 }}>
            <T s={14} lh={19} w={600} c="sub" style={{ marginHorizontal: 16, marginBottom: 8 }}>
              {g.title}
            </T>
            <View
              style={[
                {
                  marginHorizontal: 16,
                  borderRadius: 22,
                  backgroundColor: t.c.surface,
                  overflow: "hidden",
                },
                t.card,
              ]}
            >
              {g.items.map((it, i) => (
                <Press
                  key={it.title}
                  onPress={() =>
                    router.push(
                      it.params
                        ? { pathname: it.route as never, params: it.params }
                        : (it.route as never),
                    )
                  }
                  label={it.title}
                  style={{
                    minHeight: 52,
                    paddingHorizontal: 16,
                    flexDirection: "row",
                    alignItems: "center",
                    borderBottomWidth: i < g.items.length - 1 ? 1 : 0,
                    borderBottomColor: t.c.line,
                  }}
                >
                  <T s={16} lh={22} w={500} style={{ flex: 1 }}>
                    {it.title}
                  </T>
                  <Icon name="chevron-forward" size={15} c="sub2" />
                </Press>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}
