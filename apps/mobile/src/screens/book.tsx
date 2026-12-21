import { useState } from "react";
import { Pressable, Share, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DAYS, EVENING, PITCHES, PLAYERS, rupees, type Slot } from "../data";
import { Icon } from "../icons";
import { face, radius, useTheme } from "../theme";
import {
  Avatar,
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
  Txt,
  go,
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
