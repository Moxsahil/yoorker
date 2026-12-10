import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, ScrollView, Share, TextInput, View } from "react-native";

import { COMING, FEE, PAST, V, clock, factsOf, inr, type VenueId } from "@/data";
import { photo, SPORT_IMG } from "@/data/images";
import { initials, useStore } from "@/state/store";
import { family, useTheme } from "@/theme";
import {
  Avatar,
  Btn,
  Card,
  Chip,
  Footer,
  H1,
  H2,
  Header,
  Icon,
  IconTile,
  Inset,
  KV,
  Photo,
  Pill,
  Press,
  QR,
  Radio,
  RoundBtn,
  Screen,
  Seg,
  Sub,
  T,
  Toggle,
  VenueLine,
  goBack,
  useTop,
  type IconName,
} from "@/ui";
import { TabBar } from "@/ui/tabbar";

import { Ticket } from "./flow";
import { MapCrop } from "./venue";

export function Bookings({ empty }: { empty?: boolean }) {
  const t = useTheme();
  const top = useTop();
  const { booking, cancelled } = useStore();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState(params.tab === "past" ? 1 : 0);
  const f = factsOf(booking);
  const none = empty || cancelled;
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ paddingTop: top + 8, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        <T s={34} lh={40} w={700} style={{ paddingHorizontal: 16 }}>
          Bookings
        </T>
        <Seg
          items={["Upcoming", "Past"]}
          at={tab}
          onPick={setTab}
          style={{ marginHorizontal: 16, marginTop: 14, marginBottom: 16 }}
        />
        {tab === 0 && none ? (
          <View style={{ alignItems: "center", paddingHorizontal: 24, paddingTop: 80 }}>
            <Photo
              source={SPORT_IMG.pickleball}
              contentFit="contain"
              style={{ width: 100, height: 100 }}
            />
            <H1 align="center" style={{ marginTop: 20 }}>
              No games booked
            </H1>
            <Sub align="center" style={{ marginTop: 6 }}>
              Book a turf and it shows up here, with the code for the gate.
            </Sub>
            <Btn
              label="Find a turf"
              onPress={() => router.replace("/home")}
              style={{ marginTop: 22, paddingHorizontal: 30 }}
            />
          </View>
        ) : tab === 0 ? (
          <>
            <Press
              onPress={() => router.push("/booking")}
              style={{ marginHorizontal: 16, marginBottom: 30 }}
            >
              <Ticket
                id={booking.id}
                title={f.name}
                place={`${f.unit}, ${f.area}`}
                label="Next up"
                when={f.when}
                code={f.code}
                foot={`Paid ${f.paid} by ${f.by}`}
                actions={
                  <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
                    <Btn
                      label="Directions"
                      icon="navigate"
                      kind="soft"
                      h={46}
                      style={{ flex: 1 }}
                      onPress={() =>
                        Linking.openURL(
                          `https://maps.google.com/?q=${encodeURIComponent(V[booking.id].address)}`,
                        )
                      }
                    />
                    <Btn
                      label="Invite players"
                      icon="share-outline"
                      kind="soft"
                      h={46}
                      style={{ flex: 1 }}
                      onPress={() => router.push("/invite")}
                    />
                  </View>
                }
              >
                <View
                  style={{
                    position: "absolute",
                    left: 14,
                    top: 14,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    height: 28,
                    paddingHorizontal: 10,
                    borderRadius: 14,
                    backgroundColor: "rgba(20,22,26,0.6)",
                  }}
                >
                  <View
                    style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: "#45D08B" }}
                  />
                  <T s={13} lh={17} w={600} c="#FFFFFF">
                    Confirmed
                  </T>
                </View>
              </Ticket>
            </Press>
            <H2
              style={{
                paddingHorizontal: 16,
                fontSize: 20,
                lineHeight: 26,
                marginTop: 4,
                marginBottom: 6,
              }}
            >
              Coming up
            </H2>
            {COMING.map((c) => (
              <Press
                key={c.name}
                onPress={() => router.push("/booking")}
                label={c.name}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 14,
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                }}
              >
                <View
                  style={{
                    width: 54,
                    height: 60,
                    borderRadius: 12,
                    backgroundColor: t.c.fill2,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <T s={13} lh={17} w={600} c="redt">
                    {c.top}
                  </T>
                  <T s={20} lh={24} w={700}>
                    {c.num}
                  </T>
                </View>
                <View style={{ flex: 1 }}>
                  <T s={17} lh={22} w={700}>
                    {c.name}
                  </T>
                  <T s={15} lh={20} c="sub">
                    {c.time}
                  </T>
                  <T s={15} lh={20} c="sub">
                    {c.place}
                  </T>
                </View>
                <Icon name="chevron-forward" size={15} c="sub2" />
              </Press>
            ))}
          </>
        ) : (
          <>
            <Card>
              <T s={17} lh={22} w={700}>
                How was Kickback Turf?
              </T>
              <T s={14} lh={19} c="sub">
                Sat 5 Dec, 7:00 PM
              </T>
              <View style={{ flexDirection: "row", gap: 6, marginTop: 12 }}>
                {[1, 2, 3, 4, 5].map((k) => (
                  <Press
                    key={k}
                    onPress={() => router.push({ pathname: "/rate", params: { stars: String(k) } })}
                    label={`Rate ${k} out of 5`}
                    style={{
                      flex: 1,
                      height: 48,
                      borderRadius: 14,
                      backgroundColor: t.c.fill,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon name="star-outline" size={22} c="sub2" />
                  </Press>
                ))}
              </View>
            </Card>
            {PAST.map((p, i) => (
              <Press
                key={p.when}
                onPress={() =>
                  router.push({
                    pathname: "/past-booking",
                    params: {
                      state: i === 2 ? "cancelled" : i === 3 ? "noshow" : "played",
                      id: p.id,
                    },
                  })
                }
                label={V[p.id].name}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 14,
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                }}
              >
                <Photo source={photo(p.id)} radius={12} style={{ width: 64, height: 64 }} />
                <View style={{ flex: 1 }}>
                  <T s={16} lh={21} w={700}>
                    {V[p.id].name}
                  </T>
                  <T s={15} lh={20} c="sub">
                    {p.when}
                  </T>
                  <T s={15} lh={20} c="sub">
                    {p.paid}
                  </T>
                </View>
                <Btn
                  label="Book again"
                  kind="soft"
                  small
                  onPress={() => router.push({ pathname: "/venue", params: { id: p.id } })}
                />
              </Press>
            ))}
          </>
        )}
      </ScrollView>
      <TabBar at="bookings" />
    </Screen>
  );
}

function ActionRow({
  icon,
  title,
  sub,
  danger,
  onPress,
}: {
  icon: IconName;
  title: string;
  sub?: string;
  danger?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Press
      onPress={onPress}
      label={title}
      style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10 }}
    >
      <IconTile
        name={icon}
        size={34}
        r={10}
        c={danger ? t.c.redt : t.c.ink}
        bg={danger ? t.c.redtint : t.c.fill}
      />
      <View style={{ flex: 1 }}>
        <T s={16} lh={21} w={600} c={danger ? t.c.redt : t.c.ink}>
          {title}
        </T>
        {sub ? (
          <T s={14} lh={19} c="sub">
            {sub}
          </T>
        ) : null}
      </View>
      <Icon name="chevron-forward" size={15} c="sub2" />
    </Press>
  );
}

export function BookingDetail() {
  const t = useTheme();
  const { booking } = useStore();
  const f = factsOf(booking);
  const v = V[booking.id];
  return (
    <Screen>
      <Header title="Your booking" />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 40 }}>
        <Card>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              alignSelf: "flex-start",
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: t.c.greent,
            }}
          >
            <Icon name="checkmark" size={13} c="green" />
            <T s={13} lh={17} w={600} c="green">
              Confirmed
            </T>
          </View>
          <T s={26} lh={32} w={700} style={{ marginTop: 10 }}>
            {f.when}
          </T>
          <T s={17} lh={22} w={700}>
            {f.name}
          </T>
          <T s={15} lh={20} c="sub">
            {f.unit}, {f.long}
          </T>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
            <Btn
              label="Directions"
              icon="navigate"
              kind="soft"
              h={46}
              small
              style={{ flex: 1, paddingHorizontal: 8 }}
              onPress={() =>
                Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(v.address)}`)
              }
            />
            <Btn
              label="Call"
              icon="call"
              kind="soft"
              h={46}
              small
              style={{ flex: 1, paddingHorizontal: 8 }}
              onPress={() => Linking.openURL("tel:+919876543210")}
            />
            <Btn
              label="Calendar"
              icon="calendar-outline"
              kind="soft"
              h={46}
              small
              style={{ flex: 1, paddingHorizontal: 8 }}
              onPress={() => Linking.openURL("calshow:")}
            />
          </View>
        </Card>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <QR value={`YOORKER-${f.code}`} size={90} />
          <View>
            <T s={14} lh={19} c="sub">
              Show at the gate
            </T>
            <T s={26} lh={32} w={700}>
              {f.code}
            </T>
            <T s={14} lh={19} c="sub">
              Gate opens 10 minutes before
            </T>
          </View>
        </Card>
        <Card style={{ paddingVertical: 8 }}>
          <ActionRow
            icon="calendar-outline"
            title="Move to another time"
            sub="Free up to 2 hours before you play"
            onPress={() =>
              router.push({ pathname: "/slots", params: { id: booking.id, move: "1" } })
            }
          />
          <ActionRow
            icon="people-outline"
            title="Players and cost"
            sub="Invite friends and split it"
            onPress={() => router.push("/invite")}
          />
          <ActionRow
            icon="help-circle-outline"
            title="Get help"
            onPress={() => router.push("/help")}
          />
          <ActionRow
            icon="close-circle-outline"
            title="Cancel booking"
            sub={`Free until ${clock(booking.pick.at - 240, true)} today`}
            danger
            onPress={() => router.push("/cancel")}
          />
        </Card>
        <Card>
          <H2 style={{ marginBottom: 12 }}>Getting there</H2>
          <MapCrop label={v.area} />
          <T s={14} lh={19} c="sub" style={{ marginTop: 10 }}>
            {v.address}
          </T>
        </Card>
        <Card style={{ gap: 6 }}>
          <H2 style={{ marginBottom: 4 }}>Payment</H2>
          <KV k={`${f.unit}, ${f.long}`} v={f.cost} />
          <KV k="Booking fee" v={inr(FEE)} />
          {booking.cut ? <KV k="Offer" v={`−${inr(booking.cut)}`} c={t.c.green} /> : null}
          <View style={{ height: 1, backgroundColor: t.c.line, marginVertical: 8 }} />
          <KV k={`Paid by ${f.by}`} v={f.paid} strong />
          <T s={14} lh={19} c="sub" style={{ marginTop: 6 }}>
            Booking ref YK-{f.code}
          </T>
        </Card>
      </ScrollView>
    </Screen>
  );
}

export function PastBooking() {
  const t = useTheme();
  const params = useLocalSearchParams<{ state?: string; id?: string }>();
  const st = params.state === "noshow" || params.state === "cancelled" ? params.state : "played";
  const id = (params.id as VenueId) || "bfa";
  const P = {
    played: ["Played", t.c.greent, t.c.green, "Total", "₹1,220"],
    noshow: ["No-show", t.c.redtint, t.c.redt, "Total, not refunded", "₹1,220"],
    cancelled: ["Cancelled", t.c.fill2, t.c.ink, "Refunded", "₹1,200"],
  }[st];
  return (
    <Screen>
      <Header title="Your booking" />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 140 }}>
        <View
          style={[
            {
              marginHorizontal: 16,
              marginBottom: 12,
              borderRadius: 22,
              backgroundColor: t.c.surface,
              overflow: "hidden",
            },
            t.card,
          ]}
        >
          <View style={{ height: 150 }}>
            <Photo source={photo(id)} style={{ width: "100%", height: 150 }} />
            <View style={{ position: "absolute", left: 12, top: 12 }}>
              <Pill text={P[0]} bg={t.c.surface} fg={P[2]} />
            </View>
          </View>
          <View style={{ padding: 16 }}>
            <T s={21} lh={27} w={700}>
              {V[id].name}
            </T>
            <Sub>Sat 5 Dec, 7 – 8 PM · {V[id].unit}</Sub>
            <Sub>{V[id].address}</Sub>
          </View>
        </View>
        {st === "played" ? (
          <Card>
            <H2>How was it?</H2>
            <T s={15} lh={21} c="sub" style={{ marginTop: 2, marginBottom: 12 }}>
              Your rating helps other players pick a turf.
            </T>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {[1, 2, 3, 4, 5].map((k) => (
                <Press
                  key={k}
                  onPress={() =>
                    router.push({ pathname: "/rate", params: { stars: String(k), id } })
                  }
                  label={`Rate ${k} out of 5`}
                  style={{
                    flex: 1,
                    height: 52,
                    borderRadius: 14,
                    backgroundColor: t.c.fill,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon name="star" size={24} c="sub2" />
                </Press>
              ))}
            </View>
          </Card>
        ) : st === "noshow" ? (
          <Card>
            <H2>Marked as a no-show</H2>
            <T s={15} lh={21} c="sub" style={{ marginTop: 4, marginBottom: 12 }}>
              Nobody checked in at the gate, so {V[id].name} marked this game as a no-show. No-shows
              aren’t refunded.
            </T>
            <Btn label="This isn’t right" kind="soft" onPress={() => router.push("/help")} />
          </Card>
        ) : (
          <Card>
            <H2>You cancelled</H2>
            <T s={15} lh={21} c="sub" style={{ marginTop: 4, marginBottom: 12 }}>
              On Thu 3 Dec, more than 4 hours before. ₹1,200 came back to kabir@upi on Mon 7 Dec.
            </T>
            <Btn label="See refund" kind="soft" onPress={() => router.push("/refund")} />
          </Card>
        )}
        <Card style={{ gap: 6 }}>
          <H2 style={{ marginBottom: 4 }}>Payment</H2>
          <KV k={`${V[id].unit}, 1 hour`} v="₹1,200" />
          <KV k="Booking fee" v="₹20" />
          <KV k={P[3]} v={P[4]} strong />
          <T s={13} lh={17} c="sub" style={{ marginTop: 4 }}>
            Paid by UPI · Booking ref YK-7K2M
          </T>
        </Card>
      </ScrollView>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
        <Footer>
          <Btn
            label="Book again"
            onPress={() => router.push({ pathname: "/venue", params: { id } })}
          />
        </Footer>
      </View>
    </Screen>
  );
}

export function VenueCancelled() {
  const t = useTheme();
  const top = useTop();
  return (
    <Screen bg="bgp">
      <ScrollView
        contentContainerStyle={{
          paddingTop: top,
          paddingHorizontal: 16,
          paddingBottom: 30,
          gap: 20,
        }}
      >
        <RoundBtn icon="close" label="Close" />
        <View>
          <Icon name="alert-circle" size={56} c="red" />
          <H1 style={{ marginTop: 16 }}>The venue cancelled your game</H1>
          <T s={16} lh={23} c="sub" style={{ marginTop: 6 }}>
            Backfoot Arena closed Net 2 tonight for repairs after the rain. You get everything back,
            booking fee included.
          </T>
        </View>
        <Inset style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Photo source={photo("bfa")} radius={10} style={{ width: 48, height: 48 }} />
            <View style={{ flex: 1 }}>
              <T s={16} lh={22} w={700} c="sub" strike>
                Today, 7 – 8 PM
              </T>
              <T s={15} lh={20} c="sub">
                Backfoot Arena, Net 2
              </T>
            </View>
          </View>
          <View
            style={{
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: t.c.line,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
            }}
          >
            <View style={{ flex: 1 }}>
              <T s={16} lh={22} w={700}>
                ₹1,220 refund
              </T>
              <T s={14} lh={19} c="sub">
                To kabir@upi · by Mon 14 Dec
              </T>
            </View>
            <Btn label="Track" kind="soft" small h={40} onPress={() => router.push("/refund")} />
          </View>
        </Inset>
        <H2>Still free tonight</H2>
        {(
          [
            ["kbt", "Pitch 1 · 7:00 PM · 1.9 km", "₹1,600"],
            ["sky", "Rooftop pitch · 7:30 PM · 2.4 km", "₹1,800"],
          ] as [VenueId, string, string][]
        ).map(([id, line, cost]) => (
          <Inset
            key={id}
            onPress={() => router.push({ pathname: "/venue", params: { id } })}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              padding: 10,
              marginTop: -8,
            }}
          >
            <Photo source={photo(id)} radius={12} style={{ width: 58, height: 58 }} />
            <View style={{ flex: 1 }}>
              <T s={16} lh={22} w={600}>
                {V[id].name}
              </T>
              <T s={14} lh={19} c="sub">
                {line}
              </T>
            </View>
            <T s={16} lh={22} w={700}>
              {cost}
            </T>
          </Inset>
        ))}
      </ScrollView>
      <Footer>
        <Btn
          label="Pick another time here"
          onPress={() => router.push({ pathname: "/slots", params: { id: "bfa" } })}
        />
      </Footer>
    </Screen>
  );
}

const REASONS = [
  "Plans changed",
  "Not enough players",
  "Weather",
  "Found somewhere else",
  "Another reason",
];

export function Cancel() {
  const t = useTheme();
  const { booking, set } = useStore();
  const f = factsOf(booking);
  const [why, setWhy] = useState(1);
  const late = booking.pick.day === 0 && booking.pick.at - 870 < 240;
  const back = late ? 0 : f.paidN - FEE;
  return (
    <Screen>
      <Header title="Cancel booking" />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 30 }}>
        <Card>
          <VenueLine
            when={f.when}
            id={f.name}
            place={`${f.unit}, ${f.area}`}
            img={photo(booking.id)}
          />
        </Card>
        <Card style={{ gap: 6 }}>
          <H2 style={{ marginBottom: 4 }}>Your refund</H2>
          <KV k="You paid" v={f.paid} />
          <KV
            k={late ? "Under 4 hours to go" : "Booking fee, not refunded"}
            v={late ? `−${f.paid}` : `−${inr(FEE)}`}
          />
          <View style={{ height: 1, backgroundColor: t.c.line, marginVertical: 8 }} />
          <KV k="You get back" v={inr(back)} strong />
          <T s={14} lh={19} c="sub">
            Back to {f.by} in 3 to 5 working days.
          </T>
        </Card>
        <Card style={{ paddingVertical: 8 }}>
          <H2 style={{ marginTop: 8, marginBottom: 4 }}>Why are you cancelling?</H2>
          {REASONS.map((r, i) => (
            <Press
              key={r}
              onPress={() => setWhy(i)}
              label={r}
              style={{ height: 50, flexDirection: "row", alignItems: "center" }}
            >
              <T s={16} lh={22} style={{ flex: 1 }}>
                {r}
              </T>
              <Radio on={why === i} />
            </Press>
          ))}
        </Card>
      </ScrollView>
      <Footer>
        <Btn
          label="Cancel booking"
          onPress={() => {
            set({ cancelled: true });
            router.replace("/refund");
          }}
        />
        <Btn label="Keep my booking" kind="ghost" onPress={goBack} />
      </Footer>
    </Screen>
  );
}

function Done({ on }: { on: boolean }) {
  const t = useTheme();
  return on ? (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: t.c.green,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name="checkmark" size={14} c="#FFFFFF" />
    </View>
  ) : (
    <View
      style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: t.c.sub2 }}
    />
  );
}

export function Refund() {
  const t = useTheme();
  const { booking } = useStore();
  const f = factsOf(booking);
  const steps: [boolean, string, string][] = [
    [true, "Booking cancelled", "Today, 2:30 PM"],
    [true, "Refund sent to your bank", "Today, 2:31 PM"],
    [false, "In your account", "By Mon 14 Dec"],
  ];
  return (
    <Screen>
      <Header title="Refund" />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 30 }}>
        <Card>
          <T s={15} lh={20} c="sub">
            Coming back to you
          </T>
          <T s={46} lh={54} w={700}>
            {inr(f.paidN - FEE)}
          </T>
          <T s={15} lh={20} c="sub">
            To {f.by}, the way you paid
          </T>
        </Card>
        <Card>
          {steps.map(([done, title, sub], i) => (
            <View key={title} style={{ flexDirection: "row", gap: 14 }}>
              <View style={{ alignItems: "center" }}>
                <Done on={done} />
                {i < steps.length - 1 ? (
                  <View
                    style={{
                      width: 2,
                      flex: 1,
                      minHeight: 22,
                      backgroundColor: done ? t.c.green : t.c.line2,
                    }}
                  />
                ) : null}
              </View>
              <View style={{ flex: 1, paddingBottom: i < steps.length - 1 ? 14 : 0 }}>
                <T s={16} lh={22} w={600}>
                  {title}
                </T>
                <T s={14} lh={19} c="sub">
                  {sub}
                </T>
              </View>
            </View>
          ))}
        </Card>
        <Card>
          <H2 style={{ marginBottom: 12 }}>What was cancelled</H2>
          <VenueLine
            when={f.when}
            id={f.name}
            place={`${f.unit}, ${f.area}`}
            img={photo(booking.id)}
          />
          <T s={14} lh={20} c="sub" style={{ marginTop: 12 }}>
            Refund ref RF-{f.code}. Give this to your bank if it hasn’t arrived by then.
          </T>
        </Card>
      </ScrollView>
      <Footer>
        <Btn label="Done" onPress={() => router.replace("/bookings")} />
      </Footer>
    </Screen>
  );
}

const REFUNDS: { group: string; rows: [VenueId, string, string, string, boolean, string][] }[] = [
  {
    group: "On the way",
    rows: [
      [
        "bfa",
        "Backfoot Arena",
        "Venue cancelled, Mon 7 Dec",
        "Back by Mon 14 Dec",
        false,
        "₹1,220",
      ],
      [
        "kbt",
        "Kickback Turf",
        "Payment came in late, Sun 6 Dec",
        "Back by Fri 11 Dec",
        false,
        "₹1,770",
      ],
    ],
  },
  {
    group: "Arrived",
    rows: [
      ["sky", "Skyline Five", "You cancelled, Fri 27 Nov", "Arrived Wed 2 Dec", true, "₹1,480"],
      ["smh", "Smash Hall", "You cancelled, Mon 16 Nov", "Arrived Fri 20 Nov", true, "₹450"],
    ],
  },
];

export function Refunds() {
  const t = useTheme();
  return (
    <Screen>
      <Header title="Refunds" />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 40 }}>
        {REFUNDS.map((g) => (
          <View key={g.group}>
            <T
              s={14}
              lh={19}
              w={600}
              c="sub"
              style={{ marginHorizontal: 16, marginTop: 6, marginBottom: 8 }}
            >
              {g.group}
            </T>
            <View
              style={[
                {
                  marginHorizontal: 16,
                  marginBottom: 14,
                  borderRadius: 22,
                  backgroundColor: t.c.surface,
                  overflow: "hidden",
                },
                t.card,
              ]}
            >
              {g.rows.map(([id, name, why, when, arrived, amount], i) => (
                <Press
                  key={name}
                  onPress={() => router.push("/refund")}
                  label={name}
                  style={{
                    minHeight: 72,
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    borderBottomWidth: i < g.rows.length - 1 ? 1 : 0,
                    borderBottomColor: t.c.line,
                  }}
                >
                  <Photo source={photo(id)} radius={10} style={{ width: 44, height: 44 }} />
                  <View style={{ flex: 1 }}>
                    <T s={16} lh={22} w={600}>
                      {name}
                    </T>
                    <T s={14} lh={19} c="sub">
                      {why}
                    </T>
                    <T s={13} lh={18} w={600} c={arrived ? "green" : "amber"}>
                      {when}
                    </T>
                  </View>
                  <T s={16} lh={22} w={700}>
                    {amount}
                  </T>
                  <Icon name="chevron-forward" size={14} c="sub2" />
                </Press>
              ))}
            </View>
          </View>
        ))}
        <T s={13} lh={18} c="sub" style={{ marginHorizontal: 16 }}>
          Refunds go back the way you paid. Banks usually take 3 to 5 working days. If one hasn’t
          arrived by its date, give your bank the refund ref.
        </T>
      </ScrollView>
    </Screen>
  );
}

const OFTEN = [
  ["SQ", "Sameer"],
  ["RB", "Rohan"],
  ["VT", "Vikram"],
  ["IH", "Imran"],
];

export function Invite() {
  const t = useTheme();
  const { booking, name } = useStore();
  const f = factsOf(booking);
  const [split, setSplit] = useState(true);
  const [people, setPeople] = useState([
    { ini: "AS", name: "Arjun", paid: true },
    { ini: "DK", name: "Dev", paid: false },
    { ini: "NR", name: "Nikhil", paid: false },
  ]);
  const [copied, setCopied] = useState(false);
  const n = people.length + 1;
  const each = Math.round(f.paidN / n);
  return (
    <Screen>
      <Header
        title="Players and cost"
        sub={`${f.day}, ${f.time}`}
        right={
          <Press
            onPress={() => router.push("/join-share")}
            label="Friend’s view"
            style={{
              height: 36,
              paddingHorizontal: 12,
              borderRadius: 18,
              backgroundColor: t.c.fill,
              justifyContent: "center",
            }}
          >
            <T s={14} lh={18} w={600}>
              Friend’s view
            </T>
          </Press>
        }
      />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 30 }}>
        <Card
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: t.c.surface2,
            borderWidth: 1,
            borderColor: t.c.line,
          }}
        >
          <View style={{ flex: 1 }}>
            <T s={30} lh={36} w={700}>
              {split && n > 1 ? `${inr(each)} each` : f.paid}
            </T>
            <T s={14} lh={19} c="sub">
              {split && n > 1
                ? `${f.paid} split ${n} ways`
                : split
                  ? "Add players to split it"
                  : "You’re paying for everyone"}
            </T>
          </View>
          <T s={15} lh={20} w={600} style={{ marginRight: 8 }}>
            Split it
          </T>
          <Toggle on={split} onPress={() => setSplit(!split)} label="Split it" />
        </Card>
        <Card style={{ paddingVertical: 8 }}>
          <H2 style={{ marginTop: 8, marginBottom: 6 }}>Playing</H2>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 8 }}>
            <Avatar text={initials(name)} size={44} bg={t.c.ink} fg={t.c.onink} />
            <View style={{ flex: 1 }}>
              <T s={16} lh={21} w={600}>
                You
              </T>
              <T s={14} lh={19} w={600} c="green">
                Paid {f.paid}
              </T>
            </View>
          </View>
          {people.map((p) => (
            <View
              key={p.name}
              style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 8 }}
            >
              <Avatar text={p.ini} size={44} />
              <View style={{ flex: 1 }}>
                <T s={16} lh={21} w={600}>
                  {p.name}
                </T>
                <T s={14} lh={19} w={p.paid ? 600 : 400} c={p.paid ? "green" : "sub"}>
                  {p.paid ? `Paid ${inr(each)}` : split ? `Owes you ${inr(each)}` : "Invited"}
                </T>
              </View>
              <Press
                onPress={() => setPeople(people.filter((x) => x.name !== p.name))}
                label={`Remove ${p.name}`}
                style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}
              >
                <Icon name="close" size={20} c="sub" />
              </Press>
            </View>
          ))}
        </Card>
        <Card style={{ paddingVertical: 8 }}>
          <H2 style={{ marginTop: 8, marginBottom: 6 }}>You often play with</H2>
          {OFTEN.filter(([, nm]) => !people.some((p) => p.name === nm)).map(([ini, nm]) => (
            <View
              key={nm}
              style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 8 }}
            >
              <Avatar text={ini} size={44} />
              <T s={16} lh={21} w={600} style={{ flex: 1 }}>
                {nm}
              </T>
              <Btn
                label="Invite"
                kind="soft"
                small
                onPress={() => setPeople([...people, { ini, name: nm, paid: false }])}
              />
            </View>
          ))}
        </Card>
      </ScrollView>
      <Footer>
        <Btn
          label={copied ? "Link copied" : "Share invite link"}
          icon={copied ? "checkmark" : "share-outline"}
          onPress={async () => {
            await Share.share({
              message: `Join my game at ${f.name}, ${f.when}. Your share is ${inr(each)}: https://yoorker.com/j/${f.code}`,
            });
            setCopied(true);
          }}
        />
      </Footer>
    </Screen>
  );
}

export function JoinShare() {
  const t = useTheme();
  const top = useTop();
  const [paid, setPaid] = useState(false);
  const green = [t.c.greent, t.c.green];
  const grey = [t.c.fill, t.c.sub];
  const rows: [string, string, string, string, string[]][] = [
    ["KM", "#3E63DD", "Kabir", "Paid for everyone", [t.c.fill2, t.c.ink]],
    ["AM", "#11774A", "Arjun", "Paid ₹305", green],
    ["DS", "#8F5600", "Dev", "Not paid yet", grey],
    ["YOU", "#687076", "You", paid ? "Paid ₹305" : "Not paid yet", paid ? green : grey],
  ];
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingBottom: 30 }}>
        <View style={{ paddingHorizontal: 16 }}>
          <RoundBtn icon="close" label="Close" />
        </View>
        <View style={{ paddingHorizontal: 16, paddingVertical: 18, gap: 12 }}>
          <Avatar text="KM" size={56} bg="#3E63DD" />
          <H1>Kabir invited you to play</H1>
        </View>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }}>
          <Photo source={photo("bfa")} radius={12} style={{ width: 60, height: 60 }} />
          <View style={{ flex: 1 }}>
            <T s={16} lh={22} w={700}>
              Today, 7 – 8 PM
            </T>
            <T s={15} lh={20} c="sub">
              Backfoot Arena, Net 2
            </T>
            <T s={15} lh={20} c="sub">
              Sector 43 · 1.2 km
            </T>
          </View>
        </Card>
        <Card>
          <T s={14} lh={19} w={600} c="sub">
            Your share
          </T>
          <T s={40} lh={46} w={700}>
            ₹305
          </T>
          <T s={15} lh={21} c="sub">
            ₹1,220 split 4 ways. Kabir has already paid the venue for everyone.
          </T>
        </Card>
        <Card style={{ paddingVertical: 6 }}>
          {rows.map(([ini, tint, nm, state, [bg, fg]], i) => (
            <View
              key={nm}
              style={{
                minHeight: 56,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                borderBottomWidth: i < rows.length - 1 ? 1 : 0,
                borderBottomColor: t.c.line,
              }}
            >
              <Avatar text={ini} size={36} bg={tint} />
              <T s={16} lh={22} w={600} style={{ flex: 1 }}>
                {nm}
              </T>
              <Pill text={state} bg={bg} fg={fg} style={{ alignSelf: "center" }} />
            </View>
          ))}
        </Card>
        <T s={14} lh={20} c="sub" style={{ marginHorizontal: 16 }}>
          When you pay, Kabir gets ₹305 back on his payment, and everyone sees you as paid.
        </T>
      </ScrollView>
      <Footer>
        {paid ? (
          <>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 10 }}
            >
              <Icon name="checkmark-circle" size={26} c="green" />
              <View>
                <T s={16} lh={22} w={700}>
                  You’re in. Gate code 7K2M
                </T>
                <T s={14} lh={19} c="sub">
                  Kabir gets ₹305 back automatically.
                </T>
              </View>
            </View>
            <Btn label="See it in Bookings" onPress={() => router.replace("/bookings")} />
          </>
        ) : (
          <>
            <Btn label="Pay ₹305" onPress={() => setPaid(true)} />
            <Btn label="I can’t make it" kind="ghost" onPress={goBack} />
          </>
        )}
      </Footer>
    </Screen>
  );
}

const GOOD = [
  "Good surface",
  "Bright lights",
  "Clean",
  "Easy parking",
  "Started on time",
  "Friendly staff",
];
const BAD = [
  "Worn surface",
  "Poor lights",
  "Not clean",
  "Hard to park",
  "Started late",
  "Unhelpful staff",
];
const WORD = ["", "Poor", "Not great", "Okay", "Good", "Great"];

export function Rate() {
  const t = useTheme();
  const params = useLocalSearchParams<{ stars?: string; id?: string }>();
  const id = (params.id as VenueId) || "kbt";
  const [stars, setStars] = useState(Number(params.stars ?? 4));
  const [tags, setTags] = useState<string[]>(["Good surface", "Bright lights"]);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const list = stars <= 2 ? BAD : GOOD;
  return (
    <Screen>
      <Header title="Rate venue" back="close" />
      <ScrollView
        contentContainerStyle={{ paddingTop: 6, paddingBottom: 30 }}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={{ alignItems: "center" }}>
          <Photo source={photo(id)} radius={20} style={{ width: 96, height: 96 }} />
          <T s={26} lh={32} w={700} align="center" style={{ marginTop: 14 }}>
            How was {V[id].name}?
          </T>
          <T s={15} lh={20} c="sub">
            Sat 5 Dec, 7:00 PM
          </T>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
            {[1, 2, 3, 4, 5].map((k) => (
              <Press key={k} onPress={() => setStars(k)} label={`${k} stars`} hitSlop={4}>
                <Icon
                  name={k <= stars ? "star" : "star-outline"}
                  size={44}
                  c={k <= stars ? "ink" : "sub2"}
                />
              </Press>
            ))}
          </View>
          <T s={16} lh={22} w={600} style={{ marginTop: 6 }}>
            {WORD[stars]}
          </T>
        </Card>
        <Card>
          <H2>{stars <= 2 ? "What went wrong?" : "What was good?"}</H2>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            {list.map((g) => (
              <Chip
                key={g}
                label={g}
                on={tags.includes(g)}
                onPress={() =>
                  setTags(tags.includes(g) ? tags.filter((x) => x !== g) : [...tags, g])
                }
                h={40}
              />
            ))}
          </View>
        </Card>
        <Card>
          <TextInput
            value={note}
            onChangeText={setNote}
            multiline
            placeholder="Anything other players should know?"
            placeholderTextColor={t.c.sub}
            style={{
              minHeight: 100,
              borderWidth: 1,
              borderColor: t.c.line2,
              borderRadius: 16,
              padding: 16,
              paddingTop: 14,
              textAlignVertical: "top",
              fontFamily: family(500),
              fontSize: 16,
              color: t.c.ink,
            }}
          />
        </Card>
      </ScrollView>
      <Footer>
        <Btn
          label={sent ? "Thanks for rating" : "Send rating"}
          icon={sent ? "checkmark" : undefined}
          onPress={() => {
            setSent(true);
            setTimeout(goBack, 700);
          }}
        />
      </Footer>
    </Screen>
  );
}
