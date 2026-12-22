import type { Booking, VenuePage } from "@yoorker/contracts";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, Share, Text, TextInput, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PHOTOS } from "@/data/images";

import { messageOf } from "../api/client";
import { useBooking, useVenuePage } from "../api/queries";
import { PLACES, PLAYERS, rupees } from "../data";
import {
  clock,
  courtLine,
  distance,
  duration,
  localDate,
  metersBetween,
  paiseToRupees,
  relativeDay,
  shortDate,
  sportName,
  statusLabel,
  timeRange,
  type Sport,
} from "../format";
import { Icon, type IconName } from "../icons";
import { KeyValue, StateIcon, Stars, Timeline } from "../kit";
import { useHere } from "../location";
import { face, radius, type, useTheme } from "../theme";
import {
  Avatar,
  Avatars,
  Badge,
  Banner,
  BookingBar,
  Btn,
  Chip,
  Group,
  GroupLabel,
  IconBtn,
  MapImage,
  NavBar,
  Progress,
  Radio,
  Row,
  Screen,
  ScrollView,
  Toggle,
  Txt,
  VenuePin,
  back,
  go,
  tab,
} from "../ui";

function Quick({ icon, label, onPress }: { icon: IconName; label: string; onPress?: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        alignItems: "center",
        gap: 6,
        paddingVertical: 12,
        borderRadius: radius.md,
        backgroundColor: pressed ? t.c.fill : t.c.surface,
      })}
    >
      <Icon name={icon} size={22} color={t.c.ink} />
      <Txt v="caption" style={{ fontFamily: face(600) }}>
        {label}
      </Txt>
    </Pressable>
  );
}

function SampleBookingDetail() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Screen bg="surface">
      <View style={{ paddingTop: insets.top, backgroundColor: t.c.surface }}>
        <NavBar
          title="Your booking"
          right={
            <IconBtn
              name="share"
              label="Share booking"
              onPress={() =>
                Share.share({ message: "Football tonight, 6 PM at Kickback Turf. Gate code 7K2M" })
              }
            />
          }
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 60, gap: 16 }}>
        <View style={{ gap: 6, marginTop: 4 }}>
          <Badge tone="success" label="Confirmed" icon="check" />
          <Txt v="title1">Tonight, 6:00 – 7:00 PM</Txt>
          <Txt c="ink2">Kickback Turf · Pitch A · 5-a-side</Txt>
        </View>
        <Pressable onPress={() => go("booked")}>
          <Group style={{ padding: 16, flexDirection: "row", alignItems: "center", gap: 16 }}>
            <View style={{ padding: 6, borderRadius: radius.sm, backgroundColor: "#ffffff" }}>
              <QRCode
                value="https://yoorker.com/t/YRK-7K2M"
                size={84}
                color="#121412"
                backgroundColor="#ffffff"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Txt v="caption" c="ink2">
                Show at the gate
              </Txt>
              <Text
                style={{ fontFamily: face(800), fontSize: 30, letterSpacing: 4, color: t.c.ink }}
              >
                7K2M
              </Text>
              <Txt v="caption" c="ink2">
                Gate opens 10 minutes before
              </Txt>
            </View>
            <Icon name="caret-right" size={18} color={t.c.ink2} />
          </Group>
        </Pressable>
        <Group>
          <Pressable onPress={() => go("venue", { tab: "location" })} style={{ height: 120 }}>
            <MapImage />
            <VenuePin style={{ left: "50%", top: "62%" }} />
          </Pressable>
          <View style={{ padding: 16, gap: 14 }}>
            <View>
              <Txt v="label">Roof, Sector 52 Market</Txt>
              <Txt v="caption" c="ink2">
                2.4 km · about 9 min by car · free parking
              </Txt>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Quick
                icon="directions"
                label="Directions"
                onPress={() => go("venue", { tab: "location" })}
              />
              <Quick icon="phone" label="Call" />
              <Quick icon="calendar-plus" label="Calendar" />
            </View>
          </View>
        </Group>
        <Pressable onPress={() => go("split")}>
          <Group style={{ padding: 16, gap: 12 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Txt v="label">Players and cost</Txt>
              <Icon name="caret-right" size={18} color={t.c.ink2} />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Avatars ring={t.c.card} people={PLAYERS} />
              <Txt v="caption" c="ink2" style={{ flex: 1 }}>
                3 of 5 paid · ₹280 each
              </Txt>
            </View>
            <Progress value={0.6} />
          </Group>
        </Pressable>
        <Group style={{ padding: 16, gap: 10 }}>
          <Txt v="label">Payment</Txt>
          <KeyValue k="Pitch A · 1 hour" v="₹1,400" />
          <KeyValue k="Booking fee" v="₹20" />
          <KeyValue k="Coupon PLAY100" v="−₹100" />
          <KeyValue k="Paid by UPI" v="₹1,320" strong />
          <Txt v="caption" c="ink2">
            Booking ref YRK-7K2M
          </Txt>
        </Group>
        <Group>
          <Row
            first
            icon="calendar"
            title="Move to another time"
            sub="Free up to 6 hours before you play"
            chevron
            onPress={() => go("slots")}
          />
          <Row icon="headset" title="Get help" chevron onPress={() => go("help")} />
        </Group>
        <Group>
          <Pressable
            onPress={() => go("cancel")}
            style={{ height: 56, alignItems: "center", justifyContent: "center" }}
          >
            <Txt v="label" c="danger" style={{ fontSize: 16 }}>
              Cancel booking
            </Txt>
          </Pressable>
        </Group>
      </ScrollView>
    </Screen>
  );
}

function LiveBookingDetail({ booking, venue }: { booking: Booking; venue: VenuePage }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const here = useHere();
  const sport = booking.sport as Sport;
  const court = venue.courts.find((c) => c.id === booking.courtId);
  const today = localDate(new Date(), venue.timezone);
  const confirmed = booking.status === "CONFIRMED";
  const held = booking.status === "HELD";
  const tone =
    confirmed || booking.status === "COMPLETED" ? "success" : held ? "warning" : "danger";
  const away = here.here ? distance(metersBetween(here.here, venue.location)) : null;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${venue.location.lat},${venue.location.lng}`;
  return (
    <Screen bg="surface">
      <View style={{ paddingTop: insets.top, backgroundColor: t.c.surface }}>
        <NavBar
          title="Your booking"
          right={
            <IconBtn
              name="share"
              label="Share booking"
              onPress={() =>
                Share.share({
                  message: `${sportName(sport)} at ${venue.name}, ${shortDate(booking.date)} ${clock(booking.start)}. Booking ${booking.reference}`,
                })
              }
            />
          }
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140, gap: 16 }}>
        <View style={{ gap: 6, marginTop: 4 }}>
          <Badge
            tone={tone}
            label={statusLabel(booking.status, booking.paymentStatus)}
            icon={confirmed ? "check" : undefined}
          />
          <Txt v="title1">
            {relativeDay(booking.date, today)}, {timeRange(booking.start, booking.end)}
          </Txt>
          <Txt c="ink2">
            {venue.name} · {court ? courtLine(court.name, sport) : sportName(sport)}
          </Txt>
        </View>
        {confirmed && (
          <Group style={{ padding: 16, flexDirection: "row", alignItems: "center", gap: 16 }}>
            <View style={{ padding: 6, borderRadius: radius.sm, backgroundColor: "#ffffff" }}>
              <QRCode
                value={booking.reference}
                size={84}
                color="#121412"
                backgroundColor="#ffffff"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Txt v="caption" c="ink2">
                Show at the gate
              </Txt>
              <Text
                style={{ fontFamily: face(800), fontSize: 26, letterSpacing: 2, color: t.c.ink }}
              >
                {booking.reference}
              </Text>
              <Txt v="caption" c="ink2">
                The desk finds you by this code
              </Txt>
            </View>
          </Group>
        )}
        <Group style={{ padding: 16, gap: 14 }}>
          <View>
            <Txt v="label">{venue.address}</Txt>
            <Txt v="caption" c="ink2">
              {[away && `${away} away`, venue.locality, venue.city.name]
                .filter((part) => part && !venue.address.includes(part))
                .join(" · ")}
            </Txt>
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Quick
              icon="directions"
              label="Directions"
              onPress={() => Linking.openURL(directions).catch(() => undefined)}
            />
            <Quick
              icon="pin"
              label="Venue"
              onPress={() => go("venue", { slug: venue.slug, tab: "location" })}
            />
          </View>
        </Group>
        <Group style={{ padding: 16, gap: 10 }}>
          <Txt v="label">Payment</Txt>
          <KeyValue
            k={`Slot price · ${duration(booking.minutes)}`}
            v={paiseToRupees(booking.pricePaise)}
          />
          <KeyValue
            k={
              booking.paymentStatus === "NOT_PAID"
                ? "To pay"
                : booking.paymentStatus === "REFUNDED"
                  ? "Refunded"
                  : "Paid"
            }
            v={paiseToRupees(booking.pricePaise)}
            strong
          />
          <Txt v="caption" c="ink2">
            Booking ref {booking.reference}
          </Txt>
        </Group>
        <Group>
          <Row first icon="headset" title="Get help" chevron onPress={() => go("help")} />
        </Group>
      </ScrollView>
      {held && (
        <BookingBar
          stacked
          cta={`Pay ${paiseToRupees(booking.pricePaise)}`}
          onPress={() => go("checkout", { id: booking.id, slug: venue.slug })}
        />
      )}
    </Screen>
  );
}

export function BookingDetail() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string; slug?: string }>();
  const booking = useBooking(params.id);
  const venue = useVenuePage(params.slug);
  if (!params.id || !params.slug) return <SampleBookingDetail />;
  if (!booking.data || !venue.data) {
    const error = booking.error ?? venue.error;
    return (
      <Screen>
        <View style={{ paddingTop: insets.top }}>
          <NavBar title="Your booking" />
        </View>
        {error ? (
          <Txt c="danger" style={{ paddingHorizontal: 20, marginTop: 20 }}>
            {messageOf(error)}
          </Txt>
        ) : (
          <ActivityIndicator style={{ marginTop: 48 }} />
        )}
      </Screen>
    );
  }
  return <LiveBookingDetail booking={booking.data} venue={venue.data} />;
}

type PastState = "played" | "noshow" | "cancelled";

export function PastBooking() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ state?: string }>();
  const st: PastState =
    params.state === "noshow" || params.state === "cancelled" ? params.state : "played";
  const [stars, setStars] = useState(0);
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Past booking" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 150, gap: 18 }}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center", marginTop: 4 }}>
          <Image
            source={PHOTOS.sky[0]}
            style={{ width: 64, height: 64, borderRadius: radius.md }}
            contentFit="cover"
          />
          <View style={{ flex: 1 }}>
            <Txt v="title3" style={{ fontFamily: face(700) }}>
              Skyline Five
            </Txt>
            <Txt v="caption" c="ink2">
              Sun 14 Dec · 8:00 – 9:00 PM · Rooftop pitch
            </Txt>
          </View>
          <Badge
            tone={st === "played" ? "neutral" : st === "noshow" ? "warning" : "danger"}
            label={st === "played" ? "Played" : st === "noshow" ? "No-show" : "Cancelled"}
          />
        </View>
        {st === "played" && (
          <Group style={{ padding: 18, alignItems: "center", gap: 10 }}>
            <Txt v="title3" style={{ fontFamily: face(700) }}>
              How was it?
            </Txt>
            <Stars
              value={stars}
              size={36}
              onChange={(n) => {
                setStars(n);
                go("rate", { stars: String(n) });
              }}
            />
            <Txt v="caption" c="ink2" center>
              Your rating helps other players pick a turf.
            </Txt>
          </Group>
        )}
        {st === "noshow" && (
          <View style={{ gap: 10 }}>
            <Banner
              tone="warning"
              title="Marked as a no-show"
              text="The venue didn't check anyone in for this slot, so there's no refund. If you played, tell us and we'll check with them."
            />
            <Btn
              label="This isn't right"
              icon="flag"
              kind="secondary"
              size="md"
              onPress={() => go("help")}
            />
          </View>
        )}
        {st === "cancelled" && (
          <View style={{ gap: 10 }}>
            <Banner
              tone="info"
              title="You cancelled"
              text="On Thu 11 Dec, more than 6 hours before. ₹1,220 came back to arjun@okaxis on Mon 15 Dec."
            />
            <Btn
              label="See refund"
              icon="refund"
              kind="secondary"
              size="md"
              onPress={() => go("refund")}
            />
          </View>
        )}
        <Group style={{ padding: 16, gap: 10 }}>
          <Txt v="label">Payment</Txt>
          <KeyValue k="Rooftop pitch · 1 hour" v="₹1,200" />
          <KeyValue k="Booking fee" v="₹20" />
          <KeyValue k="Paid by UPI" v="₹1,220" strong />
          <Txt v="caption" c="ink2">
            Booking ref YRK-4P9Q
          </Txt>
        </Group>
        <Group>
          <Row first icon="users" title="Players" value="6" chevron onPress={() => go("players")} />
          <Row
            icon="receipt"
            title="Receipt"
            sub="Sent to arjun@gmail.com"
            chevron
            onPress={() => undefined}
          />
          <Row
            icon="headset"
            title="Get help with this booking"
            chevron
            onPress={() => go("help")}
          />
        </Group>
      </ScrollView>
      <BookingBar
        price="₹1,200"
        unit="/hr"
        sub="Same time next Sunday is free"
        cta="Book again"
        onPress={() => go("slots")}
      />
    </Screen>
  );
}

export function VenueCancelled() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar
          left={<View />}
          right={<Btn label="Close" kind="ghost" size="sm" onPress={back} />}
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 150 }}>
        <StateIcon icon="prohibit" tone="danger" size={72} />
        <Txt v="title1" style={{ marginTop: 18 }}>
          The venue cancelled your game
        </Txt>
        <Txt c="ink2" style={{ marginTop: 8 }}>
          Kickback Turf closed Pitch A tonight for repairs after the rain. You get everything back,
          booking fee included.
        </Txt>
        <Group style={{ padding: 16, marginTop: 20, gap: 10 }}>
          <KeyValue k="Tonight" v="6:00 – 7:00 PM" />
          <KeyValue k="Venue" v="Kickback Turf, Pitch A" />
        </Group>
        <Pressable onPress={() => go("refund")}>
          <Group
            style={{
              padding: 16,
              marginTop: 10,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: face(700), fontSize: 20, color: t.c.ink }}>
                ₹1,420 refund
              </Text>
              <Txt v="caption" c="ink2">
                To arjun@okaxis · by Mon 22 Dec
              </Txt>
            </View>
            <Txt v="label" c="brand">
              Track
            </Txt>
          </Group>
        </Pressable>
        <Txt v="title3" style={{ fontFamily: face(700), marginTop: 26, marginBottom: 4 }}>
          Still free tonight
        </Txt>
        {[PLACES[1], PLACES[2]].map((p) => (
          <Pressable
            key={p.id}
            onPress={() => go("venue", { id: p.id })}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              paddingVertical: 12,
              borderTopWidth: 1,
              borderTopColor: t.c.line,
            }}
          >
            <Image
              source={p.photo}
              style={{ width: 52, height: 52, borderRadius: radius.sm }}
              contentFit="cover"
            />
            <View style={{ flex: 1 }}>
              <Txt v="label">{p.name}</Txt>
              <Txt v="caption" c="brand" style={{ fontFamily: face(600) }}>
                {p.note}
              </Txt>
            </View>
            <Txt v="label" num>
              {rupees(p.from)}
            </Txt>
          </Pressable>
        ))}
      </ScrollView>
      <BookingBar cta="Pick another time" onPress={() => go("explore")} stacked />
    </Screen>
  );
}

const REASONS = [
  "Plans changed",
  "Not enough players",
  "Weather",
  "Found another venue",
  "Something else",
];

export function Cancel() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [why, setWhy] = useState<string | null>(null);
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Cancel booking" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 200, gap: 18 }}>
        <Group style={{ padding: 16, gap: 4, marginTop: 4 }}>
          <Txt v="label">Kickback Turf · Pitch A</Txt>
          <Txt v="caption" c="ink2">
            Tonight · 6:00 – 7:00 PM · in 7 hours
          </Txt>
        </Group>
        <Group style={{ padding: 16, gap: 12 }}>
          <Txt v="title3" style={{ fontFamily: face(700) }}>
            Your refund
          </Txt>
          <View style={{ flexDirection: "row", gap: 3 }}>
            <View style={{ flex: 1.2, height: 8, borderRadius: 4, backgroundColor: t.c.brand }} />
            <View style={{ flex: 1, height: 8, borderRadius: 2, backgroundColor: t.c.fill }} />
            <View style={{ flex: 0.7, height: 8, borderRadius: 4, backgroundColor: t.c.fill }} />
          </View>
          <Txt v="caption" c="ink2">
            You&apos;re more than 6 hours before kick-off, so everything comes back.
          </Txt>
          <View style={{ gap: 8, paddingTop: 4 }}>
            <KeyValue k="You paid" v="₹1,320" />
            <KeyValue k="Refund" v="₹1,320" strong />
          </View>
          <Txt v="caption" c="ink2">
            Back to arjun@okaxis in 3 to 5 working days. Friends who paid their share get theirs
            back too.
          </Txt>
        </Group>
        <View>
          <GroupLabel>Why are you cancelling?</GroupLabel>
          <Group>
            {REASONS.map((r, i) => (
              <Pressable
                key={r}
                onPress={() => setWhy(r)}
                accessibilityRole="radio"
                accessibilityState={{ checked: why === r }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 14,
                  height: 52,
                  paddingHorizontal: 16,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: t.c.line,
                }}
              >
                <Radio on={why === r} />
                <Txt style={{ fontSize: 16 }}>{r}</Txt>
              </Pressable>
            ))}
          </Group>
        </View>
      </ScrollView>
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          paddingTop: 12,
          paddingHorizontal: 20,
          paddingBottom: Math.max(insets.bottom, 12) + 8,
          backgroundColor: t.c.canvas,
          borderTopWidth: 1,
          borderTopColor: t.c.line,
          gap: 6,
        }}
      >
        <Btn
          label="Cancel and refund ₹1,320"
          kind="dangerOutline"
          block
          disabled={!why}
          onPress={() => router.replace({ pathname: "/[screen]", params: { screen: "refund" } })}
        />
        <Btn label="Keep my booking" kind="ghost" block onPress={back} />
      </View>
    </Screen>
  );
}

export function Refund() {
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Refund" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 150 }}>
        <Txt v="caption" c="ink2" style={{ marginTop: 8 }}>
          Coming back to you
        </Txt>
        <Txt v="display" num>
          ₹1,320
        </Txt>
        <Txt c="ink2">To arjun@okaxis · expected by Mon 22 Dec</Txt>
        <View style={{ marginTop: 24 }}>
          <Timeline
            steps={[
              { title: "Booking cancelled", sub: "Thu 18 Dec, 11:02 AM", state: "done" },
              { title: "Refund started", sub: "Thu 18 Dec, 11:02 AM", state: "done" },
              {
                title: "With your bank",
                sub: "Banks usually take 3 to 5 working days",
                state: "now",
              },
              { title: "Back in your account", sub: "By Mon 22 Dec", state: "next" },
            ]}
          />
        </View>
        <Group style={{ padding: 16, marginTop: 24, gap: 10 }}>
          <Txt v="label">What was cancelled</Txt>
          <KeyValue k="Kickback Turf" v="Pitch A, 5-a-side" />
          <KeyValue k="Thu 18 Dec" v="6:00 – 7:00 PM" />
        </Group>
        <Group
          style={{
            padding: 16,
            marginTop: 10,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
          }}
        >
          <View style={{ flex: 1 }}>
            <Txt v="caption" c="ink2">
              Refund ref
            </Txt>
            <Txt v="label" num style={{ letterSpacing: 0.5 }}>
              RF-82KD-1190
            </Txt>
          </View>
          <IconBtn name="copy" label="Copy refund ref" kind="tonal" small />
        </Group>
        <Txt v="caption" c="ink2" style={{ marginTop: 12 }}>
          If it hasn&apos;t arrived by Mon 22 Dec, give your bank the refund ref.
        </Txt>
      </ScrollView>
      <BookingBar stacked cta="Done" onPress={() => tab("bookings")} />
    </Screen>
  );
}

const OFTEN = [
  { initials: "IM", name: "Ishaan Mehra", tone: 2, games: 6 },
  { initials: "NK", name: "Neha Kapoor", tone: 3, games: 4 },
  { initials: "VR", name: "Vikram Rao", tone: 1, games: 2 },
];

export function Invite() {
  const insets = useSafeAreaInsets();
  const [split, setSplit] = useState(true);
  const [added, setAdded] = useState<string[]>([]);
  const n = PLAYERS.length + added.length;
  const each = Math.round(1400 / n);
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Players and cost" sub="Kickback Turf · Tonight, 6 PM" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 160, gap: 20 }}>
        <Group style={{ padding: 16, gap: 10, marginTop: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt v="title3" style={{ fontFamily: face(700) }}>
                Split it
              </Txt>
              <Txt v="caption" c="ink2">
                {split ? `₹1,400 between ${n} players` : "You pay the whole booking"}
              </Txt>
            </View>
            <Toggle on={split} onChange={() => setSplit((s) => !s)} label="Split it" />
          </View>
          {split && (
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}>
              <Txt v="title1" num>
                {rupees(each)}
              </Txt>
              <Txt c="ink2">each</Txt>
            </View>
          )}
        </Group>
        <View>
          <GroupLabel>{`Playing · ${n}`}</GroupLabel>
          <Group>
            {PLAYERS.map((p, i) => (
              <Row
                key={p.initials}
                first={i === 0}
                lead={<Avatar initials={p.initials} tone={p.tone} />}
                title={p.name}
                sub={i === 0 ? "Organiser" : p.paid ? "Paid" : "Invited · not paid yet"}
                right={
                  p.paid ? (
                    <Badge tone="success" label="Paid" />
                  ) : (
                    <Badge tone="warning" label="Pending" />
                  )
                }
              />
            ))}
            {OFTEN.filter((o) => added.includes(o.initials)).map((o) => (
              <Row
                key={o.initials}
                lead={<Avatar initials={o.initials} tone={o.tone} />}
                title={o.name}
                sub="Invite ready to send"
                right={<Badge label="New" />}
              />
            ))}
          </Group>
        </View>
        <View>
          <GroupLabel>You often play with</GroupLabel>
          <Group>
            {OFTEN.map((o, i) => {
              const on = added.includes(o.initials);
              return (
                <Row
                  key={o.initials}
                  first={i === 0}
                  lead={<Avatar initials={o.initials} tone={o.tone} />}
                  title={o.name}
                  sub={`${o.games} games together`}
                  right={
                    <Btn
                      label={on ? "Added" : "Add"}
                      icon={on ? "check" : "plus"}
                      kind={on ? "tonal" : "secondary"}
                      size="sm"
                      onPress={() =>
                        setAdded((a) =>
                          a.includes(o.initials)
                            ? a.filter((x) => x !== o.initials)
                            : [...a, o.initials],
                        )
                      }
                    />
                  }
                />
              );
            })}
          </Group>
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta="Send invites on WhatsApp"
        icon="whatsapp"
        note="Friends see their share and pay you back in the app"
        onPress={() =>
          Share.share({
            message: `Football tonight 6 PM, Kickback Turf. Your share is ${rupees(each)}: https://yoorker.com/s/7K2M`,
          })
        }
      />
    </Screen>
  );
}

export function JoinShare() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [paid, setPaid] = useState(false);
  if (paid) {
    return (
      <Screen>
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 28,
            gap: 8,
            paddingBottom: 120,
          }}
        >
          <StateIcon icon="check-circle" size={88} />
          <Txt v="title1" center style={{ marginTop: 16 }}>
            You&apos;re in
          </Txt>
          <Txt c="ink2" center>
            Gate code 7K2M. Arjun gets ₹280 back automatically.
          </Txt>
        </View>
        <BookingBar
          stacked
          cta="See it in Bookings"
          onPress={() => tab("bookings")}
          secondary={{ label: "Close", onPress: back }}
        />
      </Screen>
    );
  }
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: 200,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Avatar initials="AK" size={44} />
          <Txt v="title3" style={{ flex: 1, fontFamily: face(700) }}>
            Arjun invited you to play
          </Txt>
        </View>
        <View
          style={{
            marginTop: 18,
            borderRadius: radius.lg,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: t.c.line,
          }}
        >
          <Image source={PHOTOS.kbt[1]} style={{ height: 150 }} contentFit="cover" />
          <View style={{ padding: 16, gap: 2 }}>
            <Txt v="title3" style={{ fontFamily: face(700) }}>
              Tonight, 6 – 7 PM
            </Txt>
            <Txt c="ink2">Kickback Turf, Pitch A · 5-a-side</Txt>
            <Txt v="caption" c="ink2">
              Sector 52 · 2.4 km
            </Txt>
          </View>
        </View>
        <View
          style={{
            marginTop: 20,
            padding: 18,
            borderRadius: radius.lg,
            backgroundColor: t.c.surface,
            gap: 6,
          }}
        >
          <Txt v="caption" c="ink2">
            Your share
          </Txt>
          <Txt v="display" num>
            ₹280
          </Txt>
          <Txt c="ink2">₹1,400 split 5 ways. Arjun has already paid the venue for everyone.</Txt>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 18 }}>
          <Avatars ring={t.c.canvas} people={PLAYERS} />
          <Txt v="caption" c="ink2" style={{ flex: 1 }}>
            3 of 5 paid
          </Txt>
        </View>
        <Txt v="caption" c="ink2" style={{ marginTop: 14 }}>
          When you pay, Arjun gets ₹280 back on his payment and everyone sees you as paid.
        </Txt>
      </ScrollView>
      <BookingBar
        stacked
        cta="Pay ₹280"
        icon="lock"
        onPress={() => setPaid(true)}
        secondary={{ label: "I can't make it", onPress: back }}
      />
    </Screen>
  );
}

const TAGS = [
  "Good surface",
  "Bright lights",
  "Easy parking",
  "Clean showers",
  "Started on time",
  "Friendly staff",
];
const WORDS = ["", "Poor", "Not great", "Okay", "Good", "Great"];

export function Rate() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ stars?: string }>();
  const [stars, setStars] = useState(Number(params.stars ?? 4) || 4);
  const [tags, setTags] = useState<string[]>(["Good surface", "Bright lights"]);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  if (sent) {
    return (
      <Screen>
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 28,
            gap: 8,
            paddingBottom: 120,
          }}
        >
          <StateIcon icon="star" tone="warning" size={88} />
          <Txt v="title1" center style={{ marginTop: 16 }}>
            Thanks for rating
          </Txt>
          <Txt c="ink2" center>
            Your review of Skyline Five is live. It helps other players pick a turf.
          </Txt>
        </View>
        <BookingBar stacked cta="Done" onPress={() => tab("bookings")} />
      </Screen>
    );
  }
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Rate venue" sub="Skyline Five · Sun 14 Dec" />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 160 }}
      >
        <View style={{ alignItems: "center", gap: 10, marginTop: 16 }}>
          <Stars value={stars} size={40} onChange={setStars} />
          <Txt v="title3" style={{ fontFamily: face(700) }}>
            {WORDS[stars]}
          </Txt>
        </View>
        <Txt v="label" style={{ marginTop: 28, marginBottom: 10 }}>
          What stood out?
        </Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {TAGS.map((x) => (
            <Chip
              key={x}
              label={x}
              selected={tags.includes(x)}
              onPress={() => setTags((a) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]))}
            />
          ))}
        </View>
        <Txt v="label" style={{ marginTop: 24, marginBottom: 10 }}>
          Anything other players should know?
        </Txt>
        <TextInput
          value={note}
          onChangeText={setNote}
          multiline
          placeholder="Parking, lights, how the surface played…"
          placeholderTextColor={t.c.ink2}
          selectionColor={t.c.brand}
          style={[
            type.body,
            {
              minHeight: 110,
              padding: 14,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: t.c.lineStrong,
              backgroundColor: t.c.card,
              color: t.c.ink,
              textAlignVertical: "top",
            },
          ]}
        />
      </ScrollView>
      <BookingBar
        stacked
        cta="Send rating"
        onPress={() => setSent(true)}
        note="Shown with your first name only"
      />
    </Screen>
  );
}
