import type { Booking, VenuePage } from "@yoorker/contracts";
import { Image } from "expo-image";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Alert, Pressable, Share, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PHOTOS } from "@/data/images";

import { messageOf } from "../api/client";
import { useBooking, useHold, useLeaveHold, useVenuePage } from "../api/queries";
import { rupees, sportImg } from "../data";
import {
  clock,
  countdown,
  courtLabel,
  courtLine,
  duration,
  longDate,
  paiseToRupees,
  shortDate,
  sportId,
  sportName,
  timeRange,
  type Sport,
} from "../format";
import { useNow } from "../now";
import { Icon, type IconName } from "../icons";
import { KeyValue, Sheet, StateIcon, Timeline } from "../kit";
import { face, radius, size, type, useTheme } from "../theme";
import {
  Badge,
  BookingBar,
  Btn,
  Field,
  Group,
  GroupLabel,
  Input,
  NavBar,
  Radio,
  Row,
  Screen,
  ScrollView,
  Ticket,
  Txt,
  back,
  go,
  tab,
} from "../ui";

const swap = (screen: string, params?: Record<string, string>) =>
  router.replace({ pathname: "/[screen]", params: { screen, ...params } });

const AMOUNT = 1400;
const HOLD = 292;

type UpiApp = { id: string; name: string; mark: string };

const UPI_APPS: UpiApp[] = [
  { id: "phonepe", name: "PhonePe", mark: "Pe" },
  { id: "gpay", name: "Google Pay", mark: "G" },
  { id: "paytm", name: "Paytm", mark: "Pt" },
  { id: "bhim", name: "BHIM", mark: "B" },
];

const BANKS = ["SBI", "HDFC", "ICICI", "Axis", "Kotak"];

function useCountdown(from: number) {
  const [left, setLeft] = useState(from);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
}

function AppMark({ app, size: d = 36 }: { app: UpiApp; size?: number }) {
  const t = useTheme();
  return (
    <View
      style={{
        width: d,
        height: d,
        borderRadius: d * 0.28,
        backgroundColor: t.c.fill,
        borderWidth: 1,
        borderColor: t.c.line,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontFamily: face(700), fontSize: d * 0.38, color: t.c.ink }}>{app.mark}</Text>
    </View>
  );
}

function IconTile({ icon }: { icon: IconName }) {
  const t = useTheme();
  return (
    <View
      style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: t.c.fill,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name={icon} size={20} color={t.c.ink} />
    </View>
  );
}

function HoldPill({ time, label = "Held for you" }: { time: string; label?: string }) {
  const t = useTheme();
  return (
    <View
      style={{
        alignSelf: "center",
        height: 32,
        paddingHorizontal: 14,
        borderRadius: radius.full,
        backgroundColor: t.c.warningSoft,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
      }}
    >
      <Icon name="timer" size={16} color={t.c.warning} />
      <Text
        style={{
          fontFamily: face(600),
          fontSize: 13,
          color: t.c.warning,
          fontVariant: ["tabular-nums"],
        }}
      >
        {label} · {time}
      </Text>
    </View>
  );
}

function Fact({ icon, children }: { icon: IconName; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Icon name={icon} size={18} color={t.c.ink2} />
      <Txt style={{ flex: 1 }}>{children}</Txt>
    </View>
  );
}

function PayBar({
  app,
  amount,
  onChange,
  onPay,
}: {
  app: UpiApp;
  amount: string;
  onChange: () => void;
  onPay: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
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
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Pay using ${app.name}. Change`}
        onPress={onChange}
        style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.6 : 1 })}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Txt v="caption" c="ink2">
            Pay using
          </Txt>
          <View style={{ transform: [{ rotate: "180deg" }] }}>
            <Icon name="caret-down" size={12} color={t.c.ink2} />
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
          <AppMark app={app} size={24} />
          <Txt v="label" lines={1} style={{ flexShrink: 1 }}>
            {app.name}
          </Txt>
        </View>
      </Pressable>
      <Btn label={`Pay ${amount}`} onPress={onPay} style={{ minWidth: 172 }} />
    </View>
  );
}

type ReviewModel = {
  venue: string;
  area: string;
  photo: number | string | null;
  art: number | null;
  dateLine: string;
  timeLine: string;
  courtLine: string;
  billLine: string;
  amount: string;
  timer: string;
  rules: () => void;
  change: () => void;
  pay: () => void;
};

function ReviewView({ model }: { model: ReviewModel }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Review booking" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140 }}>
        <View
          style={{
            marginTop: 8,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            paddingVertical: 12,
            paddingHorizontal: 14,
            borderRadius: radius.md,
            backgroundColor: t.c.warningSoft,
          }}
        >
          <Icon name="timer" size={20} color={t.c.warning} />
          <View style={{ flex: 1 }}>
            <Txt v="label" style={{ fontSize: 14 }}>
              Your slot is held
            </Txt>
            <Txt v="caption" c="ink2">
              Pay before the timer runs out
            </Txt>
          </View>
          <Text
            style={{
              fontFamily: face(700),
              fontSize: 17,
              color: t.c.warning,
              fontVariant: ["tabular-nums"],
            }}
          >
            {model.timer}
          </Text>
        </View>

        <Group style={{ marginTop: 16, padding: 16, gap: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            {model.photo !== null ? (
              <Image
                source={typeof model.photo === "string" ? { uri: model.photo } : model.photo}
                style={{ width: 56, height: 56, borderRadius: radius.md }}
                contentFit="cover"
              />
            ) : (
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: radius.md,
                  backgroundColor: t.c.fill,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {model.art !== null && (
                  <Image
                    source={model.art}
                    style={{ width: 32, height: 32 }}
                    contentFit="contain"
                  />
                )}
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Txt v="title3">{model.venue}</Txt>
              <Txt v="caption" c="ink2">
                {model.area}
              </Txt>
            </View>
          </View>
          <View style={{ height: 1, backgroundColor: t.c.line }} />
          <View style={{ gap: 10 }}>
            <Fact icon="calendar">{model.dateLine}</Fact>
            <Fact icon="clock">{model.timeLine}</Fact>
            <Fact icon="ball">{model.courtLine}</Fact>
          </View>
        </Group>

        <View style={{ marginTop: 24 }}>
          <GroupLabel>Bill</GroupLabel>
          <Group style={{ padding: 16, gap: 10 }}>
            <KeyValue k={model.billLine} v={model.amount} />
            <View style={{ height: 1, backgroundColor: t.c.line, marginVertical: 2 }} />
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Txt v="label">To pay</Txt>
              <Txt v="title3" num style={{ fontFamily: face(700) }}>
                {model.amount}
              </Txt>
            </View>
          </Group>
        </View>

        <View style={{ marginTop: 24 }}>
          <Group>
            <Row
              first
              icon="receipt"
              title="Cancellation and refunds"
              sub={`${model.venue}'s rules`}
              chevron
              onPress={model.rules}
            />
          </Group>
        </View>
      </ScrollView>
      <PayBar app={UPI_APPS[0]} amount={model.amount} onChange={model.change} onPay={model.pay} />
    </Screen>
  );
}

function SampleReview() {
  const time = useCountdown(HOLD);
  return (
    <ReviewView
      model={{
        venue: "Kickback Turf",
        area: "Sector 52 · 2.4 km away",
        photo: PHOTOS.kbt[0],
        art: null,
        dateLine: "Thursday, 18 December",
        timeLine: "6:00 – 7:00 PM · 1 hour",
        courtLine: "Pitch A · 5-a-side football",
        billLine: "Slot price · 1 hour",
        amount: rupees(AMOUNT),
        timer: time,
        rules: () => go("venue", { tab: "rules" }),
        change: () => go("pay"),
        pay: () => go("pending"),
      }}
    />
  );
}

const PAYMENTS_NEXT = () =>
  Alert.alert(
    "Paying in the app comes next",
    "This slot stays held for you until the timer runs out. Nothing is charged.",
  );

function LiveReview({
  booking,
  venue,
  fresh,
}: {
  booking: Booking;
  venue: VenuePage;
  fresh: boolean;
}) {
  const navigation = useNavigation();
  const leave = useLeaveHold();
  const now = useNow(1000);
  const left = booking.holdExpiresAt ? Date.parse(booking.holdExpiresAt) - now : 0;
  const court = venue.courts.find((c) => c.id === booking.courtId);
  const sport = booking.sport as Sport;
  const ended = useRef(false);

  useEffect(() => {
    if (!fresh) return;
    const stop = navigation.addListener("removed", () => {
      if (!ended.current) leave(booking.id);
    });
    return () => queueMicrotask(stop);
  }, [navigation, fresh, booking.id, leave]);

  useEffect(() => {
    if (booking.status === "CONFIRMED") {
      ended.current = true;
      swap("booking", { id: booking.id, slug: venue.slug });
    } else if (booking.status !== "HELD" || left <= 0) {
      ended.current = true;
      swap("pay-expired", {
        slug: venue.slug,
        courtId: booking.courtId,
        date: booking.date,
        startsAt: booking.startsAt,
        start: booking.start,
        end: booking.end,
        minutes: String(booking.minutes),
        sport: booking.sport,
      });
    }
  }, [booking, venue.slug, left]);

  return (
    <ReviewView
      model={{
        venue: venue.name,
        area: [venue.locality, venue.city.name].filter(Boolean).join(", "),
        photo: venue.photos[0] ?? null,
        art: sportImg(sportId(sport)),
        dateLine: longDate(booking.date),
        timeLine: `${timeRange(booking.start, booking.end)} · ${duration(booking.minutes)}`,
        courtLine: court ? courtLine(court.name, sport) : sportName(sport),
        billLine: `Slot price · ${duration(booking.minutes)}`,
        amount: paiseToRupees(booking.pricePaise),
        timer: countdown(left),
        rules: () => go("venue", { slug: venue.slug, tab: "rules" }),
        change: PAYMENTS_NEXT,
        pay: PAYMENTS_NEXT,
      }}
    />
  );
}

function Loading({ title, error, retry }: { title: string; error: unknown; retry: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title={title} />
      </View>
      {error ? (
        <View style={{ paddingHorizontal: 24, paddingTop: 24, gap: 12 }}>
          <Txt c="danger">{messageOf(error)}</Txt>
          <Btn
            label="Try again"
            icon="retry"
            size="md"
            style={{ alignSelf: "flex-start" }}
            onPress={retry}
          />
        </View>
      ) : (
        <ActivityIndicator style={{ marginTop: 48 }} />
      )}
    </Screen>
  );
}

export function PayReview() {
  const params = useLocalSearchParams<{ id?: string; slug?: string; fresh?: string }>();
  const booking = useBooking(params.id);
  const venue = useVenuePage(params.slug);
  if (!params.id || !params.slug) return <SampleReview />;
  if (!booking.data || !venue.data) {
    return (
      <Loading
        title="Review booking"
        error={booking.error ?? venue.error}
        retry={() => {
          void booking.refetch();
          void venue.refetch();
        }}
      />
    );
  }
  return <LiveReview booking={booking.data} venue={venue.data} fresh={params.fresh === "1"} />;
}

export function PayOptions() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const time = useCountdown(HOLD - 21);
  const [pick, setPick] = useState("phonepe");
  const chosen = UPI_APPS.find((a) => a.id === pick);
  const label =
    pick === "upi-id" ? "Pay with UPI ID" : chosen ? `Pay with ${chosen.name}` : "Continue";
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Choose how to pay" sub={`${rupees(AMOUNT)} · held for ${time}`} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 190 }}>
        <View
          style={{
            marginTop: 8,
            padding: 14,
            paddingHorizontal: 16,
            borderRadius: radius.md,
            backgroundColor: t.c.infoSoft,
            gap: 2,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Icon name="info" size={18} color={t.c.info} fill />
            <Txt v="label" style={{ fontSize: 14 }}>
              Test mode, no real money
            </Txt>
          </View>
          <Txt v="callout" style={{ fontFamily: face(400) }}>
            Use UPI ID success@razorpay, or card {"4111\u00a01111\u00a01111\u00a01111"} with any
            future date and CVV.
          </Txt>
        </View>

        <View style={{ marginTop: 20 }}>
          <GroupLabel>UPI apps on this phone</GroupLabel>
          <Group>
            {UPI_APPS.map((app, i) => (
              <Row
                key={app.id}
                first={i === 0}
                lead={<AppMark app={app} />}
                title={app.name}
                right={
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    {i === 0 && <Badge label="Last used" />}
                    <Radio on={pick === app.id} />
                  </View>
                }
                onPress={() => setPick(app.id)}
              />
            ))}
            <Row
              lead={<IconTile icon="wallet" />}
              title="Pay with a UPI ID"
              sub="Works in test mode"
              right={<Radio on={pick === "upi-id"} />}
              onPress={() => setPick("upi-id")}
            />
          </Group>
        </View>

        <View style={{ marginTop: 20 }}>
          <GroupLabel>Cards</GroupLabel>
          <Group>
            <Row
              first
              lead={<IconTile icon="card" />}
              title="Credit or debit card"
              sub="Visa, Mastercard, RuPay"
              chevron
              onPress={() => go("pay-card")}
            />
          </Group>
        </View>

        <View style={{ marginTop: 20 }}>
          <GroupLabel>Netbanking</GroupLabel>
          <Group style={{ padding: 16, gap: 14 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {BANKS.map((b) => (
                <Pressable
                  key={b}
                  accessibilityRole="button"
                  style={({ pressed }) => ({
                    height: size.chip,
                    paddingHorizontal: 16,
                    borderRadius: radius.full,
                    borderWidth: 1,
                    borderColor: t.c.line,
                    backgroundColor: pressed ? t.c.fill : t.c.card,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                  })}
                >
                  <Icon name="bank" size={16} color={t.c.ink2} />
                  <Text style={[type.callout, { color: t.c.ink }]}>{b}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Txt v="label" c="brand">
                All banks
              </Txt>
              <Icon name="caret-right" size={18} color={t.c.brand} />
            </Pressable>
          </Group>
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta={`${label} · ${rupees(AMOUNT)}`}
        icon="lock"
        note="Payments by Razorpay. Your card and UPI details never reach Yoorker."
        noteIcon="shield"
        onPress={() => swap("pending")}
      />
    </Screen>
  );
}

export function PayCard() {
  const t = useTheme();
  const [num, setNum] = useState("4111 1111 1111 1111");
  const [exp, setExp] = useState("12/29");
  const [cvv, setCvv] = useState("");
  const [name, setName] = useState("Arjun Mehta");
  return (
    <Sheet
      title="Pay by card"
      footer={
        <>
          <Btn
            label={`Pay ${rupees(AMOUNT)}`}
            icon="lock"
            block
            onPress={() => swap("confirming", { demo: "1", via: "Visa card" })}
          />
          <View
            style={{ flexDirection: "row", gap: 6, justifyContent: "center", alignItems: "center" }}
          >
            <Icon name="shield" size={14} color={t.c.ink2} />
            <Txt v="caption" c="ink2" style={{ fontSize: 12 }}>
              Your bank may ask for an OTP. Cards are not saved.
            </Txt>
          </View>
        </>
      }
    >
      <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 16 }}>
        <Field label="Card number">
          <View>
            <Input value={num} onChangeText={setNum} keyboardType="number-pad" maxLength={19} />
            <View style={{ position: "absolute", right: 14, top: 14 }}>
              <Badge label="Visa" />
            </View>
          </View>
        </Field>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Field label="Expiry">
              <Input value={exp} onChangeText={setExp} placeholder="MM/YY" maxLength={5} />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label="CVV">
              <Input
                value={cvv}
                onChangeText={setCvv}
                placeholder="3 digits"
                keyboardType="number-pad"
                maxLength={4}
              />
            </Field>
          </View>
        </View>
        <Field label="Name on card">
          <Input value={name} onChangeText={setName} />
        </Field>
      </View>
    </Sheet>
  );
}

export function PayWaiting() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const time = useCountdown(HOLD - 54);
  const app = UPI_APPS[0];
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar
          left={<View />}
          right={<Btn label="Close" kind="ghost" size="sm" onPress={back} />}
        />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 200, alignItems: "center" }}
      >
        <View
          style={{
            marginTop: 28,
            width: 112,
            height: 112,
            borderRadius: 56,
            backgroundColor: t.c.brandSoft,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <AppMark app={app} size={56} />
          <View
            style={{
              position: "absolute",
              right: 4,
              bottom: 4,
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: t.c.canvas,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ActivityIndicator size="small" color={t.c.brand} />
          </View>
        </View>
        <Txt v="title1" center style={{ marginTop: 24 }}>
          Finish in {app.name}
        </Txt>
        <Txt c="ink2" center style={{ marginTop: 8 }}>
          Approve {rupees(AMOUNT)} to Kickback Turf with your UPI PIN. This screen updates by itself
          when you&apos;re done.
        </Txt>
        <View style={{ marginTop: 20 }}>
          <HoldPill time={time} label="Pitch A held" />
        </View>
        <Group style={{ alignSelf: "stretch", marginTop: 28, padding: 16, gap: 10 }}>
          <KeyValue k="Kickback Turf, Pitch A" v="Thu, 6:00 PM" />
          <KeyValue k="Amount" v={rupees(AMOUNT)} strong />
        </Group>
      </ScrollView>
      <BookingBar
        stacked
        cta={`Open ${app.name} again`}
        onPress={() => swap("confirming", { demo: "1" })}
        secondary={{ label: "Pay another way", onPress: () => swap("pay") }}
      />
    </Screen>
  );
}

export function PayConfirming() {
  const insets = useSafeAreaInsets();
  const { demo, via = "PhonePe" } = useLocalSearchParams<{ demo?: string; via?: string }>();
  useEffect(() => {
    if (!demo) return;
    const id = setTimeout(() => swap("booked", { via }), 2500);
    return () => clearTimeout(id);
  }, [demo, via]);
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar
          left={<View />}
          right={<Btn label="Close" kind="ghost" size="sm" onPress={back} />}
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 160 }}>
        <View style={{ alignItems: "center", marginTop: 24 }}>
          <StateIcon icon="check-circle" size={88} />
          <Txt v="title1" center style={{ marginTop: 24 }}>
            Payment received
          </Txt>
          <Txt c="ink2" center style={{ marginTop: 8 }}>
            We&apos;re locking in Pitch A with Kickback Turf. It usually takes a few seconds.
          </Txt>
        </View>
        <Group style={{ marginTop: 28, padding: 20 }}>
          <Timeline
            steps={[
              { title: "Paid ₹1,400", sub: `${via} · 5:58 PM`, state: "done" },
              { title: "Confirming your slot", sub: "Checking with the venue", state: "now" },
              { title: "Booked", sub: "Your ticket appears here", state: "next" },
            ]}
          />
        </Group>
        <Txt v="caption" c="ink2" center style={{ marginTop: 16 }}>
          You can leave this screen. If we can&apos;t confirm the slot, the full ₹1,400 comes back
          to you.
        </Txt>
      </ScrollView>
      <BookingBar stacked cta="Go to bookings" onPress={() => tab("bookings")} />
    </Screen>
  );
}

export function PayFailed() {
  const time = useCountdown(HOLD - 100);
  return (
    <Sheet
      footer={
        <>
          <Btn label="Try PhonePe again" icon="retry" block onPress={() => swap("pending")} />
          <Btn label="Pay another way" kind="secondary" block onPress={() => swap("pay")} />
        </>
      }
    >
      <View
        style={{
          alignItems: "center",
          paddingHorizontal: 24,
          paddingTop: 20,
          paddingBottom: 12,
          gap: 8,
        }}
      >
        <StateIcon icon="x-circle" tone="danger" size={72} />
        <Txt v="title2" center style={{ marginTop: 12 }}>
          {rupees(AMOUNT)} didn&apos;t go through
        </Txt>
        <Txt c="ink2" center>
          Nothing is booked yet. If money left your account, your bank sends it back in 5 to 7
          working days.
        </Txt>
        <View style={{ marginTop: 12, marginBottom: 4 }}>
          <HoldPill time={time} label="Pitch A still held" />
        </View>
      </View>
    </Sheet>
  );
}

function ExpiredView({
  slot,
  sub,
  photo,
  free,
  again,
  againLabel,
  other,
}: {
  slot: string;
  sub: string;
  photo: ReactNode;
  free: boolean;
  again: () => void;
  againLabel: string;
  other: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar
          left={<View />}
          right={<Btn label="Close" kind="ghost" size="sm" onPress={back} />}
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 200 }}>
        <View style={{ alignItems: "center", marginTop: 24 }}>
          <StateIcon icon="hourglass" tone="warning" size={88} />
          <Txt v="title1" center style={{ marginTop: 24 }}>
            Your 5 minutes ran out
          </Txt>
          <Txt c="ink2" center style={{ marginTop: 8 }}>
            Nothing was charged, and {slot} is open to everyone again.
          </Txt>
        </View>
        <Group style={{ marginTop: 28 }}>
          <Row
            first
            lead={photo}
            title={slot}
            sub={sub}
            right={free ? <Badge tone="success" label="Still free" /> : undefined}
          />
        </Group>
      </ScrollView>
      <BookingBar
        stacked
        cta={againLabel}
        icon="timer"
        onPress={again}
        secondary={{ label: "Pick another time", onPress: other }}
      />
    </Screen>
  );
}

const newKey = () => `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

function LiveExpired({
  venue,
  params,
}: {
  venue: VenuePage;
  params: Record<string, string | undefined>;
}) {
  const hold = useHold();
  const key = useRef(newKey());
  const court = venue.courts.find((c) => c.id === params.courtId);
  const start = params.start ?? "00:00";
  const slot = `${court ? courtLabel(court.name) : "This court"} at ${clock(start)}`;
  const again = () => {
    if (!params.courtId || !params.date || !params.startsAt || hold.isPending) return;
    hold.mutate(
      {
        courtId: params.courtId,
        date: params.date,
        startsAt: params.startsAt,
        minutes: Number(params.minutes),
        sport: params.sport as Sport | undefined,
        idempotencyKey: key.current,
      },
      {
        onSuccess: (b) => swap("checkout", { id: b.id, slug: venue.slug, fresh: "1" }),
        onError: (e) => Alert.alert("Couldn't hold it again", messageOf(e)),
      },
    );
  };
  const photo = venue.photos[0];
  return (
    <ExpiredView
      slot={slot}
      sub={`${venue.name} · ${params.date ? shortDate(params.date) : ""}`}
      photo={
        photo ? (
          <Image
            source={{ uri: photo }}
            style={{ width: 44, height: 44, borderRadius: radius.sm }}
            contentFit="cover"
          />
        ) : (
          <IconTile icon="ball" />
        )
      }
      free={false}
      again={again}
      againLabel={hold.isPending ? "Holding…" : `Hold ${clock(start)} again`}
      other={() =>
        swap("slots", {
          slug: venue.slug,
          ...(params.date && { date: params.date }),
          ...(params.sport && { sport: params.sport }),
          ...(params.minutes && { minutes: params.minutes }),
        })
      }
    />
  );
}

export function PayExpired() {
  const params = useLocalSearchParams<Record<string, string | undefined>>();
  const venue = useVenuePage(params.slug);
  if (!params.slug) {
    return (
      <ExpiredView
        slot="Pitch A at 6:00 PM"
        sub="Kickback Turf · Thu 18 Dec"
        photo={
          <Image
            source={PHOTOS.kbt[0]}
            style={{ width: 44, height: 44, borderRadius: radius.sm }}
            contentFit="cover"
          />
        }
        free
        again={() => swap("checkout")}
        againLabel="Hold 6:00 PM again"
        other={() => swap("slots")}
      />
    );
  }
  if (!venue.data) {
    return <Loading title="" error={venue.error} retry={() => void venue.refetch()} />;
  }
  return <LiveExpired venue={venue.data} params={params} />;
}

function Quick({ icon, label, onPress }: { icon: IconName; label: string; onPress?: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        alignItems: "center",
        gap: 6,
        paddingTop: 14,
        paddingBottom: 12,
        borderRadius: radius.md,
        backgroundColor: pressed ? t.c.fill : t.c.card,
        borderWidth: 1,
        borderColor: t.c.line,
      })}
    >
      <Icon name={icon} size={22} color={t.c.ink} />
      <Txt v="caption" style={{ fontFamily: face(600) }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function PayBooked() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { via = "PhonePe" } = useLocalSearchParams<{ via?: string }>();
  return (
    <Screen bg="surface" lightStatus>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View
          style={{
            backgroundColor: t.c.pitch,
            paddingTop: insets.top,
            paddingBottom: 72,
            paddingHorizontal: 20,
          }}
        >
          <View style={{ height: 52, alignItems: "flex-end", justifyContent: "center" }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => tab("bookings")}
              hitSlop={8}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, paddingHorizontal: 4 })}
            >
              <Txt v="label" style={{ color: t.c.onPitch }}>
                Done
              </Txt>
            </Pressable>
          </View>
          <View style={{ alignItems: "center", gap: 6 }}>
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: t.c.volt,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="check" size={32} color={t.c.onVolt} weight="bold" />
            </View>
            <Txt v="title1" style={{ color: t.c.onPitch, marginTop: 10 }}>
              You&apos;re booked
            </Txt>
            <Txt style={{ color: t.c.onPitch, opacity: 0.8 }}>
              Kickback Turf · Thu 18 Dec, 6:00 PM
            </Txt>
          </View>
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: -52 }}>
          <Ticket
            code="BK-00042"
            rows={[
              ["Time", "6:00 – 7:00 PM"],
              ["Pitch", "Pitch A · 5-a-side"],
              ["Paid", "₹1,400"],
              ["Paid with", via],
            ]}
          />
        </View>
        <Txt v="caption" c="ink2" center style={{ marginTop: 12, paddingHorizontal: 32 }}>
          Show this code at the gate. It&apos;s also in Bookings.
        </Txt>
        <View style={{ paddingHorizontal: 20, marginTop: 16, flexDirection: "row", gap: 10 }}>
          <Quick icon="calendar-plus" label="Calendar" />
          <Quick
            icon="directions"
            label="Directions"
            onPress={() => go("venue", { tab: "location" })}
          />
          <Quick
            icon="share"
            label="Share"
            onPress={() =>
              Share.share({ message: "Football at Kickback Turf, Thu 6 PM. Booking BK-00042" })
            }
          />
        </View>
      </ScrollView>
      <BookingBar stacked cta="View booking" onPress={() => go("booking")} />
    </Screen>
  );
}
