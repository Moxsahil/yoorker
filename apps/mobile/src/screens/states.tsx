import { useState } from "react";
import { ActivityIndicator, Platform, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EVENING } from "../data";
import { Icon, type IconName } from "../icons";
import { EmptyArt, GateCode, StateIcon } from "../kit";
import { SearchBar } from "../search";
import { face, radius, useTheme } from "../theme";
import {
  Banner,
  BookingBar,
  Btn,
  Group,
  IconBtn,
  MapImage,
  NavBar,
  Screen,
  ScrollView,
  Seg,
  TabDock,
  Txt,
  go,
} from "../ui";
import { SlotTile } from "./book";

export function NoBookings() {
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<"up" | "past">("up");
  return (
    <Screen bg="surface">
      <View style={{ paddingTop: insets.top + 14, paddingHorizontal: 20 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            justifyContent: "space-between",
            paddingBottom: 12,
          }}
        >
          <Txt v="title1">Bookings</Txt>
          <IconBtn name="calendar" label="Calendar" />
        </View>
        <Seg
          items={[
            ["up", "Upcoming"],
            ["past", "Past"],
          ]}
          value={view}
          onChange={setView}
        />
      </View>
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 32,
          paddingBottom: 120,
          gap: 8,
        }}
      >
        <EmptyArt />
        <Txt v="title2" center style={{ marginTop: 14 }}>
          {view === "up" ? "No games booked yet" : "Nothing played yet"}
        </Txt>
        <Txt c="ink2" center>
          {view === "up"
            ? "Pick a sport and a time. Turfs near Sector 29 have slots open tonight."
            : "Games you play show up here, ready to book again."}
        </Txt>
        <Btn
          label="Find a turf"
          style={{ marginTop: 12, alignSelf: "center" }}
          onPress={() => go("home")}
        />
      </View>
    </Screen>
  );
}

export function LocationOff() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <MapImage style={{ opacity: 0.45 }} />
      <View style={{ position: "absolute", top: insets.top + 8, left: 16, right: 16 }}>
        <SearchBar query="Any sport · Today" meta="Distance unknown · location off" />
      </View>
      <TabDock>
        <View
          style={{
            marginHorizontal: 16,
            marginBottom: 16,
            padding: 20,
            borderRadius: radius.xl,
            backgroundColor: t.c.canvas,
            boxShadow: t.shadow2,
            gap: 10,
          }}
        >
          <StateIcon icon="map-line" tone="info" size={56} />
          <Txt v="title3" style={{ fontFamily: face(700) }}>
            Location is off
          </Txt>
          <Txt c="ink2">Turn it on to see how far each turf is, or pick an area yourself.</Txt>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 6 }}>
            <Btn label="Turn on" icon="locate" size="md" style={{ flex: 1 }} />
            <Btn
              label="Choose area"
              kind="secondary"
              size="md"
              style={{ flex: 1 }}
              onPress={() => go("area")}
            />
          </View>
        </View>
      </TabDock>
    </Screen>
  );
}

export function SlotTaken() {
  const insets = useSafeAreaInsets();
  const [pick, setPick] = useState<number | null>(null);
  const slots = EVENING.map((s, i) => (i === 1 ? { ...s, state: "booked" as const } : s));
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Pick a slot" sub="Kickback Turf" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140 }}>
        <View style={{ marginTop: 8 }}>
          <Banner
            tone="danger"
            title="Someone just booked 6:00 PM"
            text="It went while you were paying. You weren't charged. 7:00 PM on Pitch A is still free."
          />
        </View>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginTop: 22,
            marginBottom: 10,
          }}
        >
          <Txt v="label">Evening</Txt>
          <Txt v="caption" c="ink2">
            Thu 18 Dec
          </Txt>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {slots.map((s, i) => (
            <SlotTile key={s.at} slot={s} selected={pick === i} onPress={() => setPick(i)} />
          ))}
        </View>
      </ScrollView>
      <BookingBar
        price={pick === null ? undefined : `₹${slots[pick].price.toLocaleString("en-IN")}`}
        sub={pick === null ? undefined : `Thu 18 Dec · ${slots[pick].at} · Pitch A`}
        cta={pick === null ? "Pick a new time" : "Continue"}
        stacked={pick === null}
        onPress={() => pick !== null && go("checkout")}
      />
    </Screen>
  );
}

export function Offline() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [trying, setTrying] = useState(false);
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 40,
          paddingHorizontal: 24,
          paddingBottom: 160,
        }}
      >
        <StateIcon icon="wifi-off" tone="neutral" size={80} />
        <Txt v="title1" style={{ marginTop: 20 }}>
          You&apos;re offline
        </Txt>
        <Txt c="ink2" style={{ marginTop: 8 }}>
          You can&apos;t book or pay until you&apos;re connected. Your tickets still work.
        </Txt>
        <View style={{ marginTop: 24 }}>
          <GateCode code="7K2M" sub="6:00 – 7:00 PM · Kickback Turf, Pitch A" />
        </View>
        {trying && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 20 }}>
            <ActivityIndicator color={t.c.brand} />
            <Txt c="ink2">Checking your connection…</Txt>
          </View>
        )}
      </ScrollView>
      <BookingBar
        stacked
        cta="Try again"
        icon="retry"
        onPress={() => {
          setTrying(true);
          setTimeout(() => setTrying(false), 1500);
        }}
      />
    </Screen>
  );
}

export function UpdateRequired() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const ios = Platform.OS === "ios";
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 48,
          paddingHorizontal: 24,
          paddingBottom: 160,
        }}
      >
        <View
          style={{
            width: 84,
            height: 84,
            borderRadius: 20,
            backgroundColor: "#0a6b45",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: t.shadow2,
          }}
        >
          <Text style={{ fontFamily: face(800), fontSize: 40, color: "#ffffff" }}>Y</Text>
          <View
            style={{
              position: "absolute",
              right: 12,
              bottom: 12,
              width: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: t.c.volt,
            }}
          />
        </View>
        <Txt v="title1" style={{ marginTop: 24 }}>
          Update Yoorker to keep booking
        </Txt>
        <Txt c="ink2" style={{ marginTop: 8 }}>
          This version can&apos;t make new bookings any more. The update takes about a minute.
        </Txt>
        <Group style={{ padding: 16, marginTop: 24, gap: 12 }}>
          <Txt v="label">Still works while you update</Txt>
          {(
            [
              ["ticket", "Your tickets and gate codes"],
              ["calendar", "Your upcoming bookings"],
              ["refund", "Refunds already on the way"],
            ] as [IconName, string][]
          ).map(([icon, label]) => (
            <View key={label} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Icon name={icon} size={20} color={t.c.brand} />
              <Txt>{label}</Txt>
            </View>
          ))}
        </Group>
        <Txt v="caption" c="ink2" style={{ marginTop: 12 }}>
          You have 1.0. The latest is 1.4.
        </Txt>
      </ScrollView>
      <BookingBar
        stacked
        cta={ios ? "Update on the App Store" : "Update on Google Play"}
        icon={ios ? "app-store" : "play-store"}
      />
    </Screen>
  );
}

export function ServerError() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 40,
          paddingHorizontal: 24,
          paddingBottom: 180,
        }}
      >
        <StateIcon icon="cloud-warning" tone="warning" size={80} />
        <Txt v="title1" style={{ marginTop: 20 }}>
          Something went wrong on our side
        </Txt>
        <Txt c="ink2" style={{ marginTop: 8 }}>
          It isn&apos;t your connection. Your bookings and payments are safe. Try again in a minute.
        </Txt>
        <View style={{ marginTop: 24 }}>
          <GateCode code="7K2M" sub="6:00 – 7:00 PM · Kickback Turf, Pitch A" />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16 }}>
          <Txt v="caption" c="ink2">
            Error ref 7F3A-21
          </Txt>
          <Icon name="copy" size={14} color={t.c.ink2} />
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta="Try again"
        icon="retry"
        secondary={{ label: "Get help", onPress: () => go("help") }}
      />
    </Screen>
  );
}
