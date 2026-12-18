import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, Share, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PHOTOS } from "@/data/images";

import { DAYS, EVENING, PITCHES, PLAYERS, rupees, type Slot } from "../data";
import { Icon, type IconName } from "../icons";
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
  HScroll,
  IconBtn,
  NavBar,
  Progress,
  Radio,
  Row,
  Screen,
  ScrollView,
  Seg,
  Ticket,
  Toggle,
  Txt,
  go,
  tab,
} from "../ui";

export function SlotTile({
  slot,
  selected,
  onPress,
}: {
  slot: Slot;
  selected?: boolean;
  onPress?: () => void;
}) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const w = Math.floor((width - 40 - 16) / 3);
  const booked = slot.state === "booked";
  const fg = selected ? t.c.onBrand : t.c.ink;
  return (
    <Pressable
      disabled={booked}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: booked }}
      accessibilityLabel={`${slot.at}, ${booked ? "booked" : rupees(slot.price)}`}
      style={{
        width: w,
        height: 62,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        backgroundColor: selected ? t.c.brand : booked ? t.c.surface : t.c.card,
        borderWidth: selected || booked ? 0 : 1,
        borderColor: t.c.line,
      }}
    >
      <Txt v="label" num strike={booked} style={{ color: booked ? t.c.ink3 : fg }}>
        {slot.at}
      </Txt>
      {slot.state === "few" && !selected ? (
        <View style={{ paddingHorizontal: 6, borderRadius: 5, backgroundColor: t.c.volt }}>
          <Text style={{ fontFamily: face(600), fontSize: 12, lineHeight: 16, color: t.c.onVolt }}>
            1 left
          </Text>
        </View>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          {slot.state === "peak" && !selected && (
            <Icon name="lightning" size={12} fill color={t.c.warning} />
          )}
          <Text
            style={{
              fontFamily: face(500),
              fontSize: 12,
              lineHeight: 16,
              fontVariant: ["tabular-nums"],
              color: selected ? t.c.onBrand : slot.state === "peak" ? t.c.warning : t.c.ink2,
            }}
          >
            {booked ? "Booked" : rupees(slot.price)}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function Slots() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [sport, setSport] = useState<"football" | "cricket">("football");
  const [day, setDay] = useState(0);
  const [mins, setMins] = useState(60);
  const [slot, setSlot] = useState(1);
  const [pitch, setPitch] = useState("a");
  const chosen = EVENING[slot];
  const p = PITCHES.find((x) => x.id === pitch) ?? PITCHES[0];
  const hourly =
    p.price + (chosen.state === "peak" ? 400 : 0) - (chosen.at === "10:00 PM" ? 200 : 0);
  const price = Math.round((hourly * mins) / 60);
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar
          title="Pick a slot"
          sub="Kickback Turf"
          right={<IconBtn name="calendar" label="Month view" />}
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View style={{ paddingHorizontal: 20, marginTop: 8 }}>
          <Seg
            items={[
              ["football", "Football"],
              ["cricket", "Box cricket"],
            ]}
            value={sport}
            onChange={setSport}
          />
        </View>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            paddingHorizontal: 20,
            marginTop: 20,
            marginBottom: 10,
          }}
        >
          <Txt v="label">December</Txt>
          <Txt v="caption" c="ink2">
            Prices per hour
          </Txt>
        </View>
        <HScroll>
          {DAYS.map((d, i) => {
            const on = i === day;
            const fg = on ? t.c.onBrand : d.off ? t.c.ink3 : t.c.ink;
            const sub = on ? t.c.onBrand : d.off ? t.c.ink3 : t.c.ink2;
            return (
              <Pressable
                key={i}
                onPress={() => !d.off && setDay(i)}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: d.off }}
                accessibilityLabel={`${d.day} ${d.date}, ${d.hint}`}
                style={{
                  width: 54,
                  height: 74,
                  borderRadius: radius.md,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: on ? t.c.brand : d.off ? t.c.surface : t.c.card,
                  borderWidth: on || d.off ? 0 : 1,
                  borderColor: t.c.line,
                }}
              >
                <Text style={{ fontFamily: face(500), fontSize: 12, lineHeight: 16, color: sub }}>
                  {d.day}
                </Text>
                <Text
                  style={{
                    fontFamily: face(700),
                    fontSize: 20,
                    lineHeight: 24,
                    color: fg,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {d.date}
                </Text>
                <Text style={{ fontFamily: face(600), fontSize: 11, lineHeight: 14, color: sub }}>
                  {d.hint}
                </Text>
              </Pressable>
            );
          })}
        </HScroll>
        <HScroll style={{ marginTop: 18 }}>
          {[60, 90, 120].map((m) => (
            <Chip key={m} label={`${m} min`} selected={mins === m} onPress={() => setMins(m)} />
          ))}
        </HScroll>
        <View style={{ paddingHorizontal: 20, marginTop: 22 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 10 }}>
            <Txt v="label">Evening</Txt>
            <Txt v="caption" c="ink2">
              {EVENING.filter((s) => s.state !== "booked").length} open
            </Txt>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {EVENING.map((s, i) => (
              <SlotTile key={s.at} slot={s} selected={i === slot} onPress={() => setSlot(i)} />
            ))}
          </View>
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 22, gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 2 }}>
            <Txt v="label">Choose a pitch</Txt>
            <Txt v="caption" c="ink2">
              2 free at {chosen.at.replace(":00", "")}
            </Txt>
          </View>
          {PITCHES.map((x) => {
            const on = x.id === pitch;
            return (
              <Pressable
                key={x.id}
                onPress={() => setPitch(x.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 14,
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  borderRadius: radius.lg,
                  backgroundColor: t.c.card,
                  borderWidth: on ? 2 : 1,
                  borderColor: on ? t.c.brand : t.c.line,
                }}
              >
                <Radio on={on} />
                <View style={{ flex: 1 }}>
                  <Txt v="label" style={{ fontSize: 16, lineHeight: 22 }}>
                    {x.name}
                  </Txt>
                  <Txt v="caption" c="ink2">
                    {x.detail}
                  </Txt>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Txt
                    v="label"
                    num
                    style={{ fontSize: 16, lineHeight: 22, fontFamily: face(700) }}
                  >
                    {rupees(x.price)}
                  </Txt>
                  <Txt v="caption" c="ink2" style={{ fontSize: 12, lineHeight: 16 }}>
                    per hour
                  </Txt>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <BookingBar
        price={rupees(price)}
        sub={`${DAYS[day].day} ${DAYS[day].date} Dec · ${chosen.at} · ${mins} min · ${p.name}`}
        cta="Continue"
        onPress={() => go("checkout")}
      />
    </Screen>
  );
}

function Divider() {
  const t = useTheme();
  return <View style={{ height: 8, backgroundColor: t.c.surface, marginVertical: 24 }} />;
}

function BillRow({
  label,
  value,
  save,
  icon,
}: {
  label: string;
  value: string;
  save?: boolean;
  icon?: IconName;
}) {
  const t = useTheme();
  const c = save ? t.c.brand : t.c.ink2;
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Txt style={{ color: c }}>{label}</Txt>
        {icon && <Icon name={icon} size={16} color={t.c.ink2} />}
      </View>
      <Txt num style={{ fontFamily: face(500), color: save ? t.c.brand : t.c.ink }}>
        {value}
      </Txt>
    </View>
  );
}

export function Checkout() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [split, setSplit] = useState(true);
  const [coupon, setCoupon] = useState(true);
  const total = 1400 + 20 - (coupon ? 100 : 0);
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Review and pay" />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 170 }}>
        <View
          style={{
            paddingHorizontal: 20,
            marginTop: 12,
            flexDirection: "row",
            alignItems: "center",
            gap: 14,
          }}
        >
          <Image
            source={PHOTOS.kbt[3]}
            style={{ width: 64, height: 64, borderRadius: radius.md }}
            contentFit="cover"
          />
          <View style={{ flex: 1 }}>
            <Txt v="label">Kickback Turf · Pitch A</Txt>
            <Txt v="caption" c="ink2">
              Thu 18 Dec · 6:00 – 7:00 PM · 5-a-side
            </Txt>
          </View>
          <Btn label="Edit" kind="ghost" size="sm" onPress={() => go("slots")} />
        </View>
        <Divider />
        <View style={{ paddingHorizontal: 20 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt v="title3">Split with friends</Txt>
              <Txt v="caption" c="ink2">
                {split
                  ? "You pay now. Each friend pays you back ₹280 in the app."
                  : "You pay the whole booking."}
              </Txt>
            </View>
            <Toggle on={split} onChange={() => setSplit((s) => !s)} label="Split with friends" />
          </View>
          {split && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginTop: 14,
              }}
            >
              <Avatars ring={t.c.canvas} people={PLAYERS} />
              <Btn
                label="Add player"
                icon="plus"
                kind="secondary"
                size="sm"
                onPress={() => go("invite")}
              />
            </View>
          )}
        </View>
        <Divider />
        <View style={{ paddingHorizontal: 20, gap: 14 }}>
          {coupon ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                padding: 12,
                paddingLeft: 14,
                borderRadius: radius.md,
                backgroundColor: t.c.brandSoft,
              }}
            >
              <Icon name="tag" size={22} color={t.c.brand} />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: face(700),
                    fontSize: 15,
                    letterSpacing: 0.4,
                    color: t.c.brand,
                  }}
                >
                  PLAY100
                </Text>
                <Text style={[type.caption, { fontFamily: face(500), color: t.c.brand }]}>
                  Applied · you save ₹100
                </Text>
              </View>
              <IconBtn
                name="x"
                label="Remove coupon"
                kind="plain"
                small
                color={t.c.brand}
                onPress={() => setCoupon(false)}
              />
            </View>
          ) : (
            <View
              style={{
                height: 52,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: t.c.lineStrong,
                backgroundColor: t.c.card,
                flexDirection: "row",
                alignItems: "center",
                paddingLeft: 16,
                paddingRight: 8,
                gap: 10,
              }}
            >
              <Icon name="tag" size={20} color={t.c.ink2} />
              <Txt v="bodyLg" c="ink2" style={{ flex: 1 }}>
                Coupon code
              </Txt>
              <Btn label="Apply PLAY100" kind="tonal" size="sm" onPress={() => setCoupon(true)} />
            </View>
          )}
          <View style={{ gap: 10 }}>
            <BillRow label="Pitch A · 1 hour" value="₹1,400" />
            <BillRow label="Booking fee" value="₹20" icon="info" />
            {coupon && <BillRow label="Coupon PLAY100" value="−₹100" save />}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "baseline",
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: t.c.line,
              }}
            >
              <Txt v="title3" style={{ fontFamily: face(700) }}>
                To pay
              </Txt>
              <Txt v="title2" num>
                {rupees(total)}
              </Txt>
            </View>
          </View>
          <Pressable
            onPress={() => go("pay")}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              padding: 14,
              borderRadius: radius.md,
              backgroundColor: t.c.surface,
            }}
          >
            <Icon name="wallet" size={22} color={t.c.ink} />
            <View style={{ flex: 1 }}>
              <Txt v="caption" c="ink2">
                Pay with
              </Txt>
              <Txt v="label">UPI · arjun@okaxis</Txt>
            </View>
            <Txt v="label" c="brand">
              Change
            </Txt>
          </Pressable>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Icon name="calendar" size={16} color={t.c.ink2} />
            <Txt v="caption" c="ink2">
              Free cancellation until 12:00 PM today
            </Txt>
          </View>
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta={`Pay ${rupees(total)}`}
        icon="lock"
        note="Secured by Razorpay · UPI, cards, netbanking"
        noteIcon="shield"
        onPress={() => go("pay")}
      />
    </Screen>
  );
}

function Quick({ icon, label, onPress }: { icon: IconName; label: string; onPress?: () => void }) {
  const t = useTheme();
  return (
    <Pressable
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

export function Booked() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Screen bg="surface">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 170 }}>
        <View
          style={{
            height: 52,
            paddingHorizontal: 16,
            alignItems: "flex-end",
            justifyContent: "center",
          }}
        >
          <Btn label="Done" kind="ghost" size="sm" onPress={() => tab("bookings")} />
        </View>
        <View style={{ alignItems: "center", paddingHorizontal: 20, gap: 6 }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: t.c.brandSoft,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="check-circle" size={34} fill color={t.c.brand} />
          </View>
          <Txt v="title1" style={{ marginTop: 8 }}>
            You&apos;re booked
          </Txt>
          <Txt c="ink2">Kickback Turf · Thu 18 Dec, 6:00 PM</Txt>
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
          <Ticket
            code="YRK-7K2M"
            rows={[
              ["Time", "6:00 – 7:00 PM"],
              ["Pitch", "Pitch A · 5-a-side"],
            ]}
          />
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 16, flexDirection: "row", gap: 10 }}>
          <Quick icon="calendar-plus" label="Calendar" />
          <Quick icon="pin" label="Directions" onPress={() => go("venue", { tab: "location" })} />
          <Quick
            icon="share"
            label="Share"
            onPress={() =>
              Share.share({ message: "Football tonight at Kickback Turf, 6 PM. Ticket YRK-7K2M" })
            }
          />
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta="Collect ₹1,120 from 4 friends"
        icon="whatsapp"
        note="They pay ₹280 each. Paid shares come back to you."
        onPress={() => go("split")}
      />
    </Screen>
  );
}

export function Split() {
  const insets = useSafeAreaInsets();
  const [reminded, setReminded] = useState<string[]>([]);
  const paid = PLAYERS.filter((p) => p.paid).length;
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Split payment" sub="Kickback Turf · Tonight, 6 PM" />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View style={{ paddingHorizontal: 20, marginTop: 18 }}>
          <Txt v="caption" c="ink2">
            Collected
          </Txt>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
            <Txt v="display" num>
              {rupees(paid * 280)}
            </Txt>
            <Txt c="ink2" num>
              of ₹1,400
            </Txt>
          </View>
          <View style={{ marginTop: 12 }}>
            <Progress value={paid / PLAYERS.length} height={8} />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
            <Txt v="caption" c="ink2">
              {paid} of {PLAYERS.length} paid
            </Txt>
            <Txt v="caption" c="ink2" num>
              ₹280 each
            </Txt>
          </View>
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
          <Banner text="When a friend pays, their ₹280 is refunded to your UPI. Nothing to chase." />
        </View>
        <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
          <GroupLabel>Players</GroupLabel>
          <Group>
            {PLAYERS.map((p, i) => (
              <Row
                key={p.initials}
                first={i === 0}
                lead={<Avatar initials={p.initials} tone={p.tone} />}
                title={p.name}
                sub={reminded.includes(p.initials) ? "₹280 due · reminded just now" : p.note}
                right={
                  p.paid ? (
                    <Badge tone="success" label="Paid" icon="check" />
                  ) : (
                    <Btn
                      label={reminded.includes(p.initials) ? "Sent" : "Remind"}
                      kind="secondary"
                      size="sm"
                      disabled={reminded.includes(p.initials)}
                      onPress={() => setReminded((r) => [...r, p.initials])}
                    />
                  )
                }
              />
            ))}
          </Group>
        </View>
      </ScrollView>
      <BookingBar
        stacked
        cta="Send payment link"
        icon="whatsapp"
        onPress={() =>
          Share.share({ message: "Pay your ₹280 for football tonight: https://yoorker.com/s/7K2M" })
        }
      />
    </Screen>
  );
}
