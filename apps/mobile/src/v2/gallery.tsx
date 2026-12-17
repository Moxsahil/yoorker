import { router } from "expo-router";
import type { ComponentType } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "./icons";
import { EditProfile, Help, PaymentMethods, Players, Refunds, Settings } from "./screens/account";
import { Booked, Checkout, Slots, Split } from "./screens/book";
import { Alerts, Filters, Offers, Saved, Search } from "./screens/find";
import {
  BookingDetail,
  Cancel,
  Invite,
  JoinShare,
  PastBooking,
  Rate,
  Refund,
  VenueCancelled,
} from "./screens/manage";
import { BookSheet, Failed, LatePaid, NoTimes, Pending, PayWith, Reviews } from "./screens/pay";
import { Area, Join, Level, Notify, Phone, Splash, Times } from "./screens/setup";
import { Code, Details, Location, SignIn, Sports } from "./screens/start";
import { Offline, ServerError, SlotTaken, UpdateRequired } from "./screens/states";
import { Venue } from "./screens/venue";
import { face, radius, useV2 } from "./theme";
import { Screen, ScrollView, Seg, Txt, go } from "./ui";

export const SCREENS: Record<string, ComponentType> = {
  splash: Splash,
  signin: SignIn,
  code: Code,
  sports: Sports,
  level: Level,
  times: Times,
  location: Location,
  area: Area,
  details: Details,
  notify: Notify,
  phone: Phone,
  join: Join,
  search: Search,
  filters: Filters,
  saved: Saved,
  offers: Offers,
  alerts: Alerts,
  venue: Venue,
  reviews: Reviews,
  slots: Slots,
  "no-times": NoTimes,
  book: BookSheet,
  checkout: Checkout,
  pay: PayWith,
  pending: Pending,
  failed: Failed,
  "late-paid": LatePaid,
  booked: Booked,
  split: Split,
  booking: BookingDetail,
  past: PastBooking,
  "venue-cancelled": VenueCancelled,
  cancel: Cancel,
  refund: Refund,
  invite: Invite,
  "join-share": JoinShare,
  rate: Rate,
  settings: Settings,
  "edit-profile": EditProfile,
  help: Help,
  "payment-methods": PaymentMethods,
  refunds: Refunds,
  players: Players,
  "slot-taken": SlotTaken,
  offline: Offline,
  "update-required": UpdateRequired,
  "server-error": ServerError,
};

export const SHEETS = ["book", "filters", "pay", "join"];

const GROUPS: { title: string; items: [string, string, Record<string, string>?][] }[] = [
  {
    title: "Sign in and first-time setup",
    items: [
      ["splash", "Splash"],
      ["signin", "Sign in"],
      ["code", "Email code"],
      ["sports", "1 · What you play"],
      ["level", "2 · How you play"],
      ["times", "3 · When you play"],
      ["location", "4 · Where you play"],
      ["area", "Choose your area"],
      ["details", "5 · Your details"],
      ["notify", "6 · Turn on notifications"],
      ["phone", "Add mobile number"],
      ["join", "Sign in to book (sheet)"],
    ],
  },
  {
    title: "Main tabs",
    items: [
      ["home", "Home"],
      ["explore", "Explore map"],
      ["bookings", "Bookings"],
      ["profile", "Profile"],
    ],
  },
  {
    title: "Venue and booking",
    items: [
      ["venue", "Venue · Book", { tab: "book" }],
      ["venue", "Venue · About", { tab: "about" }],
      ["venue", "Venue · Rules", { tab: "rules" }],
      ["venue", "Venue · Location", { tab: "location" }],
      ["reviews", "Reviews"],
      ["book", "Tap a slot, confirm (sheet)"],
      ["slots", "Pick a slot"],
      ["no-times", "No times left today"],
      ["checkout", "Review and pay"],
      ["pay", "Pay with (sheet)"],
      ["pending", "Waiting for payment"],
      ["failed", "Payment failed"],
      ["late-paid", "Payment came in late"],
      ["booked", "Booked, with ticket"],
    ],
  },
  {
    title: "Your bookings",
    items: [
      ["booking", "Your booking"],
      ["past", "Past booking · played", { state: "played" }],
      ["past", "Past booking · no-show", { state: "noshow" }],
      ["past", "Past booking · cancelled", { state: "cancelled" }],
      ["venue-cancelled", "Venue cancelled your game"],
      ["cancel", "Cancel booking"],
      ["refund", "Refund"],
      ["split", "Split payment"],
      ["invite", "Players and cost"],
      ["join-share", "Pay your share (friend)"],
      ["rate", "Rate venue"],
    ],
  },
  {
    title: "Finding a turf",
    items: [
      ["search", "Search"],
      ["filters", "Filters (sheet)"],
      ["saved", "Saved venues"],
      ["offers", "Offers"],
      ["alerts", "Notifications"],
    ],
  },
  {
    title: "Account and help",
    items: [
      ["settings", "Settings and appearance"],
      ["edit-profile", "Edit profile"],
      ["help", "Help"],
      ["payment-methods", "Payment methods"],
      ["refunds", "Refunds"],
      ["players", "Players you invite"],
    ],
  },
  {
    title: "When something's missing",
    items: [
      ["bookings", "No bookings", { state: "empty" }],
      ["explore", "Location off", { state: "location-off" }],
      ["slot-taken", "Slot just taken"],
      ["offline", "No internet"],
      ["update-required", "Update required"],
      ["server-error", "Something went wrong"],
    ],
  },
];

export function Gallery() {
  const t = useV2();
  const insets = useSafeAreaInsets();
  const count = GROUPS.reduce((n, g) => n + g.items.length, 0);
  return (
    <Screen bg="surface">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 60 }}>
        <View style={{ paddingHorizontal: 20 }}>
          <Txt v="label" c="brand">
            New design · v2
          </Txt>
          <Txt v="title1">{count} screens</Txt>
          <Txt c="ink2" style={{ marginTop: 4 }}>
            Pitch green, Figtree and the system tab bar, with Liquid Glass on iOS 26. Tap a screen
            to open it; everything links to the next step. Sample data only.
          </Txt>
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
          <Seg
            items={[
              ["system", "Automatic"],
              ["light", "Light"],
              ["dark", "Dark"],
            ]}
            value={t.mode}
            onChange={t.setMode}
          />
        </View>
        {GROUPS.map((g) => (
          <View key={g.title} style={{ paddingHorizontal: 20, marginTop: 24 }}>
            <Txt
              v="caption"
              c="ink2"
              style={{ fontFamily: face(600), marginBottom: 8, paddingHorizontal: 4 }}
            >
              {g.title}
            </Txt>
            <View
              style={{
                backgroundColor: t.c.card,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: t.c.line,
                overflow: "hidden",
              }}
            >
              {g.items.map(([id, label, params], i) => (
                <Pressable
                  key={label}
                  onPress={() => go(id, params)}
                  style={({ pressed }) => ({
                    height: 52,
                    paddingHorizontal: 16,
                    flexDirection: "row",
                    alignItems: "center",
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: t.c.line,
                    backgroundColor: pressed ? t.c.fill : "transparent",
                  })}
                >
                  <Txt style={{ flex: 1, fontFamily: face(500), fontSize: 16 }}>{label}</Txt>
                  <Icon name="caret-right" size={18} color={t.c.ink2} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          style={{ alignSelf: "center", marginTop: 28, padding: 10 }}
        >
          <Txt v="label" c="ink2">
            Back to the old preview
          </Txt>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}
