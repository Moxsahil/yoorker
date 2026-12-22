import type { MyBooking } from "@yoorker/contracts";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, View } from "react-native";

import { messageOf } from "../api/client";
import { useMyBookings } from "../api/queries";
import { useSession } from "../api/session";
import { sportImg } from "../data";
import {
  clock,
  clockAt,
  courtLabel,
  deviceToday,
  paiseToRupees,
  phoneLabel,
  relativeDay,
  shortDate,
  sportId,
  sportName,
  statusLabel,
  timeRange,
  type Sport,
} from "../format";
import { Icon } from "../icons";
import { EmptyArt } from "../kit";
import { face, radius, useTheme, type Mode } from "../theme";
import {
  Avatar,
  Badge,
  Banner,
  Btn,
  Group,
  GroupLabel,
  IconBtn,
  Row,
  Screen,
  ScrollView,
  Seg,
  Txt,
  go,
  useTabScroll,
} from "../ui";
import { VenuePhoto } from "./discover";

function PastRow({ booking, first }: { booking: MyBooking; first?: boolean }) {
  const t = useTheme();
  const sport = booking.sport as Sport;
  return (
    <Pressable
      onPress={() => go("booking", { id: booking.id, slug: booking.venue.slug })}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        padding: 12,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: t.c.line,
      }}
    >
      <VenuePhoto
        photo={booking.venue.photo}
        art={sportImg(sportId(sport))}
        style={{ width: 56, height: 56, borderRadius: radius.md }}
      />
      <View style={{ flex: 1 }}>
        <Txt v="label">{booking.venue.name}</Txt>
        <Txt v="caption" c="ink2">
          {shortDate(booking.date)} · {clock(booking.start)} · {sportName(sport)}
        </Txt>
        {booking.status !== "COMPLETED" && booking.status !== "CONFIRMED" && (
          <Txt v="caption" c="danger">
            {statusLabel(booking.status, booking.paymentStatus)}
          </Txt>
        )}
      </View>
      <Btn
        label="Book again"
        kind="tonal"
        size="sm"
        onPress={() => go("venue", { slug: booking.venue.slug })}
      />
    </Pressable>
  );
}

function UpcomingCard({ booking, today }: { booking: MyBooking; today: string }) {
  const sport = booking.sport as Sport;
  const open = () => go("booking", { id: booking.id, slug: booking.venue.slug });
  return (
    <Group>
      <Pressable onPress={open} style={{ height: 132 }}>
        <VenuePhoto
          photo={booking.venue.photo}
          art={sportImg(sportId(sport))}
          style={{ flex: 1 }}
        />
      </Pressable>
      <View style={{ padding: 16, gap: 12 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Txt v="title3">
              {booking.venue.name} · {courtLabel(booking.courtName)}
            </Txt>
            <Txt v="caption" c="ink2">
              {relativeDay(booking.date, today)} · {timeRange(booking.start, booking.end)}
            </Txt>
          </View>
          <Badge tone="success" label="Confirmed" />
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Btn
            label="Ticket"
            icon="ticket"
            kind="tonal"
            size="md"
            style={{ flex: 1, paddingHorizontal: 8 }}
            onPress={open}
          />
          <Btn
            label="Map"
            icon="pin"
            kind="tonal"
            size="md"
            style={{ flex: 1, paddingHorizontal: 8 }}
            onPress={() => go("venue", { slug: booking.venue.slug, tab: "location" })}
          />
        </View>
      </View>
    </Group>
  );
}

function HeldCard({ booking, today }: { booking: MyBooking; today: string }) {
  const sport = booking.sport as Sport;
  return (
    <Pressable onPress={() => go("checkout", { id: booking.id, slug: booking.venue.slug })}>
      <Group style={{ padding: 16, gap: 12 }}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <VenuePhoto
            photo={booking.venue.photo}
            art={sportImg(sportId(sport))}
            style={{ width: 64, height: 64, borderRadius: radius.md }}
          />
          <View style={{ flex: 1 }}>
            <Txt v="label" style={{ fontSize: 16, lineHeight: 22 }}>
              {booking.venue.name} · {courtLabel(booking.courtName)}
            </Txt>
            <Txt v="callout" c="ink2" style={{ fontFamily: face(400) }}>
              {relativeDay(booking.date, today)} · {timeRange(booking.start, booking.end)}
            </Txt>
          </View>
        </View>
        {booking.holdExpiresAt && (
          <Banner
            tone="warning"
            text={`Pay ${paiseToRupees(booking.pricePaise)} by ${clockAt(booking.holdExpiresAt)} to keep this slot.`}
          />
        )}
      </Group>
    </Pressable>
  );
}

function EmptyBookings({ upcoming }: { upcoming: boolean }) {
  return (
    <View style={{ alignItems: "center", paddingHorizontal: 32, paddingTop: 48, gap: 8 }}>
      <EmptyArt />
      <Txt v="title2" center style={{ marginTop: 14 }}>
        {upcoming ? "No games booked yet" : "Nothing played yet"}
      </Txt>
      <Txt c="ink2" center>
        {upcoming
          ? "Pick a sport and a time at a turf near you."
          : "Games you play show up here, ready to book again."}
      </Txt>
      <Btn
        label="Find a turf"
        style={{ marginTop: 12, alignSelf: "center" }}
        onPress={() => go("home")}
      />
    </View>
  );
}

export function Bookings() {
  const scroll = useTabScroll(14);
  const [view, setView] = useState<"up" | "past">("up");
  const upcoming = view === "up";
  const list = useMyBookings(upcoming ? "upcoming" : "past");
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const today = deviceToday();
  const { refetch } = list;
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
  return (
    <Screen bg="surface">
      <ScrollView
        {...scroll}
        refreshControl={
          <RefreshControl refreshing={list.isRefetching} onRefresh={() => void refetch()} />
        }
      >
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
        {list.isPending ? (
          <ActivityIndicator style={{ marginTop: 48 }} />
        ) : list.isError ? (
          <View style={{ paddingHorizontal: 20, marginTop: 20, gap: 12 }}>
            <Banner tone="danger" text={messageOf(list.error)} />
            <Btn
              label="Try again"
              icon="retry"
              kind="secondary"
              size="md"
              style={{ alignSelf: "flex-start" }}
              onPress={() => void refetch()}
            />
          </View>
        ) : items.length === 0 ? (
          <EmptyBookings upcoming={upcoming} />
        ) : upcoming ? (
          <View style={{ paddingHorizontal: 20, marginTop: 20, gap: 12 }}>
            {items.map((b) =>
              b.status === "HELD" ? (
                <HeldCard key={b.id} booking={b} today={today} />
              ) : (
                <UpcomingCard key={b.id} booking={b} today={today} />
              ),
            )}
          </View>
        ) : (
          <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
            <Group>
              {items.map((b, i) => (
                <PastRow key={b.id} booking={b} first={i === 0} />
              ))}
            </Group>
          </View>
        )}
        {list.hasNextPage && (
          <Btn
            label={list.isFetchingNextPage ? "Loading…" : "Show more"}
            kind="ghost"
            size="md"
            style={{ alignSelf: "center", marginTop: 12 }}
            onPress={() => void list.fetchNextPage()}
          />
        )}
      </ScrollView>
    </Screen>
  );
}

const MODES: Mode[] = ["system", "light", "dark"];
const MODE_LABEL: Record<Mode, string> = { system: "System", light: "Light", dark: "Dark" };

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

export function Profile() {
  const t = useTheme();
  const scroll = useTabScroll(18);
  const session = useSession();
  const user = session.status === "in" ? session.me.user : null;
  const name = user?.name ?? user?.email ?? "Player";
  const detail = [user?.email, user?.phone && phoneLabel(user.phone)].filter(Boolean).join(" · ");
  return (
    <Screen bg="surface">
      <ScrollView {...scroll}>
        <View
          style={{ paddingHorizontal: 20, flexDirection: "row", alignItems: "center", gap: 16 }}
        >
          <Avatar initials={initialsOf(name) || "?"} size={72} />
          <View style={{ flex: 1 }}>
            <Txt v="title2" lines={1}>
              {name}
            </Txt>
            {detail ? (
              <Txt v="caption" c="ink2" lines={1}>
                {detail}
              </Txt>
            ) : null}
          </View>
          <IconBtn name="pencil" label="Edit profile" onPress={() => go("edit-profile")} />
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
              onPress={() => void session.end()}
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
