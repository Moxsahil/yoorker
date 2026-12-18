import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { PHOTOS } from "@/data/images";

import { HERE } from "../data";
import { Icon } from "../icons";
import { face, radius, useTheme, type Mode } from "../theme";
import {
  Avatar,
  Badge,
  Banner,
  Btn,
  Group,
  GroupLabel,
  IconBtn,
  MapImage,
  Progress,
  Row,
  Screen,
  ScrollView,
  Seg,
  Txt,
  VenuePin,
  go,
  useTabScroll,
} from "../ui";

function PastRow({
  photo,
  title,
  when,
  first,
  state,
}: {
  photo: number;
  title: string;
  when: string;
  first?: boolean;
  state: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => go("past", { state })}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        padding: 12,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: t.c.line,
      }}
    >
      <Image
        source={photo}
        style={{ width: 56, height: 56, borderRadius: radius.md }}
        contentFit="cover"
      />
      <View style={{ flex: 1 }}>
        <Txt v="label">{title}</Txt>
        <Txt v="caption" c="ink2">
          {when}
        </Txt>
      </View>
      <Btn label="Book again" kind="tonal" size="sm" onPress={() => go("slots")} />
    </Pressable>
  );
}

export function Bookings() {
  const scroll = useTabScroll(14);
  const [view, setView] = useState<"up" | "past">("up");
  return (
    <Screen bg="surface">
      <ScrollView {...scroll}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            justifyContent: "space-between",
            paddingHorizontal: 20,
            paddingBottom: 12,
          }}
        >
          <Txt v="title1">Bookings</Txt>
          <IconBtn name="calendar" label="Calendar" />
        </View>
        <View style={{ paddingHorizontal: 20 }}>
          <Seg
            items={[
              ["up", "Upcoming"],
              ["past", "Past"],
            ]}
            value={view}
            onChange={setView}
          />
        </View>
        {view === "up" ? (
          <View style={{ paddingHorizontal: 20, marginTop: 20, gap: 12 }}>
            <Group>
              <Pressable onPress={() => go("booking")} style={{ height: 132 }}>
                <MapImage />
                <VenuePin style={{ left: "50%", top: "62%" }} />
              </Pressable>
              <View style={{ padding: 16, gap: 12 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Txt v="title3">Kickback Turf · Pitch A</Txt>
                    <Txt v="caption" c="ink2">
                      Tonight · 6:00 – 7:00 PM
                    </Txt>
                  </View>
                  <Badge tone="success" label="Confirmed" />
                </View>
                <Pressable onPress={() => go("split")} style={{ gap: 6 }}>
                  <Progress value={0.6} />
                  <Txt v="caption" c="ink2" num>
                    ₹840 of ₹1,400 collected · 3 of 5 paid
                  </Txt>
                </Pressable>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Btn
                    label="Ticket"
                    icon="ticket"
                    kind="tonal"
                    size="md"
                    style={{ flex: 1, paddingHorizontal: 8 }}
                    onPress={() => go("booked")}
                  />
                  <Btn
                    label="Map"
                    icon="pin"
                    kind="tonal"
                    size="md"
                    style={{ flex: 1, paddingHorizontal: 8 }}
                    onPress={() => go("venue", { tab: "location" })}
                  />
                  <Btn
                    label="Invite"
                    icon="users"
                    kind="tonal"
                    size="md"
                    style={{ flex: 1, paddingHorizontal: 8 }}
                    onPress={() => go("split")}
                  />
                </View>
              </View>
            </Group>
            <Group style={{ padding: 16, gap: 12 }}>
              <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
                <Image
                  source={PHOTOS.smh[0]}
                  style={{ width: 64, height: 64, borderRadius: radius.md }}
                  contentFit="cover"
                />
                <View style={{ flex: 1 }}>
                  <Txt v="label" style={{ fontSize: 16, lineHeight: 22 }}>
                    Smash Hall · Court 2
                  </Txt>
                  <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
                    Sat 20 Dec · 7:00 – 8:00 AM
                  </Txt>
                </View>
              </View>
              <Banner tone="warning" text="Pay ₹500 by 9:00 PM today to keep this court." />
            </Group>
          </View>
        ) : (
          <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
            <GroupLabel>Earlier this month</GroupLabel>
            <Group>
              <PastRow
                first
                photo={PHOTOS.sky[0]}
                title="Skyline Five"
                when="Sun 14 Dec · 8:00 PM · Football"
                state="played"
              />
              <PastRow
                photo={PHOTOS.bfa[0]}
                title="Backfoot Arena"
                when="Wed 10 Dec · 7:00 PM · Box cricket"
                state="cancelled"
              />
              <PastRow
                photo={PHOTOS.glp[0]}
                title="Glasshouse Padel"
                when="Sat 6 Dec · 9:00 AM · Padel"
                state="noshow"
              />
            </Group>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const MODES: Mode[] = ["system", "light", "dark"];
const MODE_LABEL: Record<Mode, string> = { system: "System", light: "Light", dark: "Dark" };

export function Profile() {
  const t = useTheme();
  const scroll = useTabScroll(18);
  const stats = [
    ["24", "Games"],
    ["31h", "On court"],
    ["₹640", "Saved"],
  ];
  return (
    <Screen bg="surface">
      <ScrollView {...scroll}>
        <View
          style={{ paddingHorizontal: 20, flexDirection: "row", alignItems: "center", gap: 16 }}
        >
          <Avatar initials="AK" size={72} />
          <View style={{ flex: 1 }}>
            <Txt v="title2">Arjun Kapoor</Txt>
            <Txt v="caption" c="ink2">
              {HERE.city} · playing since Mar 2026
            </Txt>
          </View>
          <IconBtn name="pencil" label="Edit profile" onPress={() => go("edit-profile")} />
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 20, flexDirection: "row", gap: 10 }}>
          {stats.map(([n, label]) => (
            <View
              key={label}
              style={{
                flex: 1,
                paddingVertical: 12,
                paddingHorizontal: 14,
                borderRadius: radius.md,
                backgroundColor: t.c.card,
                borderWidth: 1,
                borderColor: t.c.line,
              }}
            >
              <Txt v="title2" num>
                {n}
              </Txt>
              <Txt v="caption" c="ink2">
                {label}
              </Txt>
            </View>
          ))}
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 24, gap: 20 }}>
          <View>
            <GroupLabel>Account</GroupLabel>
            <Group>
              <Row
                first
                icon="user"
                title="Personal details"
                chevron
                onPress={() => go("edit-profile")}
              />
              <Row
                icon="card"
                title="Payment methods"
                value="UPI"
                chevron
                onPress={() => go("payment-methods")}
              />
              <Row
                icon="bookmark"
                title="Saved venues"
                value="3"
                chevron
                onPress={() => go("saved")}
              />
              <Row icon="users" title="Players you invite" chevron onPress={() => go("players")} />
              <Row icon="refund" title="Refunds" chevron onPress={() => go("refunds")} />
              <Row icon="percent" title="Offers" value="3" chevron onPress={() => go("offers")} />
            </Group>
          </View>
          <View>
            <GroupLabel>Preferences</GroupLabel>
            <Group>
              <Row first icon="bell" title="Notifications" chevron onPress={() => go("settings")} />
              <Row
                icon="moon"
                title="Appearance"
                value={MODE_LABEL[t.mode]}
                chevron
                onPress={() => t.setMode(MODES[(MODES.indexOf(t.mode) + 1) % MODES.length])}
              />
              <Row
                icon="translate"
                title="Language"
                value="English"
                chevron
                onPress={() => go("settings")}
              />
            </Group>
          </View>
          <View>
            <GroupLabel>Support</GroupLabel>
            <Group>
              <Row first icon="headset" title="Help" chevron onPress={() => go("help")} />
              <Row icon="gear" title="Settings" chevron onPress={() => go("settings")} />
            </Group>
          </View>
          <Group>
            <Pressable
              onPress={() => go("signin")}
              style={{ height: 56, alignItems: "center", justifyContent: "center" }}
            >
              <Txt v="label" c="danger" style={{ fontSize: 16 }}>
                Log out
              </Txt>
            </Pressable>
          </Group>
          <View
            style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 }}
          >
            <Icon name="info" size={14} color={t.c.ink2} />
            <Txt v="caption" c="ink2">
              Tap Appearance to switch light and dark
            </Txt>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
