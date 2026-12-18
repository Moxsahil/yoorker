import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Linking, ScrollView, Share, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import {
  FEE,
  OFFERS,
  SHUT,
  STRIP,
  V,
  clock,
  costOf,
  factsOf,
  inr,
  isFree,
  lasts,
  longDay,
  span,
  slotsFor,
  unitOf,
  type Pick,
  type VenueId,
} from "@/data";
import { photo } from "@/data/images";
import { PAY_LABEL, maskPhone, useStore, type PayKey } from "@/state/store";
import { useTheme } from "@/theme";
import {
  Btn,
  Card,
  FloatBar,
  Footer,
  H1,
  H2,
  Header,
  Icon,
  IconTile,
  Inset,
  KV,
  Photo,
  Press,
  QR,
  Radio,
  RoundBtn,
  Screen,
  Seg,
  Sub,
  T,
  VenueLine,
  goBack,
  useBottom,
  useTop,
  type IconName,
} from "@/ui";

const PERIODS: [number, number][] = [
  [360, 720],
  [720, 1020],
  [1020, 1380],
];

export function Slots({ taken: showTaken }: { taken?: boolean }) {
  const t = useTheme();
  const params = useLocalSearchParams<{ id?: string; move?: string }>();
  const { draft, set } = useStore();
  const id = (params.id as VenueId) || draft.id || "bfa";
  const v = V[id];
  const [day, setDay] = useState(0);
  const [dur, setDur] = useState(60);
  const [period, setPeriod] = useState(2);
  const [at, setAt] = useState<number | null>(1140);
  const [court, setCourt] = useState(unitOf(id));
  const times = useMemo(() => {
    const [a, b] = PERIODS[period];
    const out: number[] = [];
    for (let x = a; x + 30 <= b && x + dur <= SHUT; x += 30) out.push(x);
    return out.filter((x) => !(day === 0 && x < 1020) || period !== 2 || x >= 1020);
  }, [period, dur, day]);
  const anyFree = (x: number) =>
    v.courts.some((_, ci) => isFree(id, { day, at: x, dur, court: ci }));
  const sel = at !== null && anyFree(at) ? at : null;
  const courtFree = (ci: number) => sel !== null && isFree(id, { day, at: sel, dur, court: ci });
  const ci =
    sel !== null && courtFree(court)
      ? court
      : sel !== null
        ? v.courts.findIndex((_, k) => courtFree(k))
        : -1;
  const pick: Pick | null = sel !== null && ci >= 0 ? { day, at: sel, dur, court: ci } : null;
  const next = () => {
    if (!pick) return;
    set({ draft: { id, pick }, cut: 0 });
    if (params.move) {
      set((s) => ({ booking: { ...s.booking, pick } }));
      router.replace("/booking");
    } else router.push("/review");
  };
  return (
    <Screen bg="bgp">
      <Header title="Pick a time" sub={v.name} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 4 }}
        >
          {STRIP.map((d, i) => {
            const on = i === day;
            return (
              <Press
                key={d.num}
                onPress={() => setDay(i)}
                label={longDay(i)}
                style={{
                  width: 54,
                  height: 66,
                  borderRadius: 14,
                  backgroundColor: on ? t.c.ink : t.c.fill,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <T s={13} lh={17} w={500} c={on ? t.c.oninks : t.c.sub}>
                  {d.top}
                </T>
                <T s={20} lh={25} w={700} c={on ? t.c.onink : t.c.ink}>
                  {d.num}
                </T>
              </Press>
            );
          })}
        </ScrollView>
        <View
          style={{
            paddingHorizontal: 16,
            marginTop: 18,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <T s={16} lh={21} w={600} style={{ flex: 1 }}>
            How long?
          </T>
          <View
            style={{
              height: 44,
              borderRadius: 22,
              backgroundColor: t.c.fill,
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 6,
            }}
          >
            <Press
              onPress={() => setDur(Math.max(60, dur - 30))}
              label="Shorter"
              style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}
            >
              <Icon name="remove" size={20} c={dur > 60 ? "ink" : "sub2"} />
            </Press>
            <T s={15} lh={20} w={600} align="center" style={{ width: 84 }}>
              {lasts(dur)}
            </T>
            <Press
              onPress={() => setDur(Math.min(180, dur + 30))}
              label="Longer"
              style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}
            >
              <Icon name="add" size={20} c="ink" />
            </Press>
          </View>
        </View>
        <Seg
          items={["Morning", "Afternoon", "Evening"]}
          at={period}
          onPick={setPeriod}
          style={{ marginHorizontal: 16, marginTop: 16 }}
        />
        <View
          style={{
            paddingHorizontal: 16,
            marginTop: 12,
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          {times.map((x) => {
            const free = anyFree(x) && !(day === 0 && x < 870);
            const on = free && x === sel;
            return (
              <Press
                key={x}
                onPress={free ? () => setAt(x) : undefined}
                label={clock(x, true)}
                style={{
                  width: "31.8%",
                  height: 52,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: on ? t.c.ink : free ? t.c.line2 : t.c.line,
                  backgroundColor: on ? t.c.ink : "transparent",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: free ? 1 : 0.55,
                }}
              >
                <T
                  s={15}
                  lh={19}
                  w={700}
                  c={on ? t.c.onink : free ? t.c.ink : t.c.sub}
                  strike={!free}
                >
                  {clock(x, true)}
                </T>
                <T s={13} lh={17} c={on ? t.c.oninks : "sub"}>
                  {free
                    ? inr(
                        costOf(id, {
                          day,
                          at: x,
                          dur,
                          court: Math.max(
                            0,
                            v.courts.findIndex((_, k) => isFree(id, { day, at: x, dur, court: k })),
                          ),
                        }),
                      )
                    : "Booked"}
                </T>
              </Press>
            );
          })}
        </View>
        <T s={20} lh={26} w={700} style={{ paddingHorizontal: 16, marginTop: 26, marginBottom: 4 }}>
          Pick a {v.word}
        </T>
        {v.courts.map((c, k) => {
          const free = courtFree(k);
          const on = free && k === ci;
          return (
            <Press
              key={c.n}
              onPress={free ? () => setCourt(k) : undefined}
              label={c.n}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
                paddingHorizontal: 16,
                paddingVertical: 12,
                opacity: free ? 1 : 0.5,
              }}
            >
              <Radio on={on} />
              <View style={{ flex: 1 }}>
                <T s={16} lh={21} w={700}>
                  {c.n}
                </T>
                <T s={14} lh={19} c="sub">
                  {c.d}
                </T>
              </View>
              <T s={16} lh={21} w={700} c={free ? "ink" : "sub"}>
                {free && sel !== null ? inr(costOf(id, { day, at: sel, dur, court: k })) : "Booked"}
              </T>
            </Press>
          );
        })}
      </ScrollView>
      <FloatBar
        title={pick ? span(pick) : "Pick a time"}
        sub={pick ? `${v.courts[pick.court].n}, ${inr(costOf(id, pick))}` : "to continue"}
        label={params.move ? "Move here" : "Continue"}
        onPress={next}
      />
      {showTaken ? <TakenSheet id={id} /> : null}
    </Screen>
  );
}

function TakenSheet({ id }: { id: VenueId }) {
  const t = useTheme();
  const bottom = useBottom();
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const alts = slotsFor(id, 0)
    .filter((s) => s.at !== 1140)
    .concat([{ id, day: 0, at: 1170, time: "7:30 PM", cost: 1200 }])
    .slice(0, 3);
  return (
    <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}>
      <Press
        onPress={() => setOpen(false)}
        style={{ flex: 1, backgroundColor: t.c.scrim }}
        label="Close"
      />
      <View
        style={[
          {
            position: "absolute",
            left: 8,
            right: 8,
            bottom: 8,
            borderRadius: 32,
            backgroundColor: t.c.surface,
            padding: 20,
            paddingBottom: bottom,
          },
          t.lift,
        ]}
      >
        <T s={24} lh={30} w={700}>
          7:00 PM just went
        </T>
        <Sub style={{ marginTop: 6 }}>
          Someone paid for it first. You haven’t been charged. These are still open:
        </Sub>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 18 }}>
          {alts.map((s) => (
            <Press
              key={s.at}
              onPress={() => {
                setOpen(false);
                router.push("/review");
              }}
              label={s.time}
              style={{
                flex: 1,
                height: 56,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: t.c.line2,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <T s={16} lh={20} w={700}>
                {s.time}
              </T>
              <T s={13} lh={17} c="sub">
                {inr(s.cost)}
              </T>
            </Press>
          ))}
        </View>
        <Btn
          label="See all times"
          kind="ghost"
          onPress={() => setOpen(false)}
          style={{ marginTop: 10 }}
        />
      </View>
    </View>
  );
}

export function NoTimes() {
  const t = useTheme();
  const [day, setDay] = useState(0);
  const DAYS = [
    ["Today", "Today", 0, ""],
    ["Tomorrow", "Tomorrow, Tue 8 Dec", 9, "6:00 AM"],
    ["Wed 9", "Wed 9 Dec", 12, "6:00 AM"],
    ["Thu 10", "Thu 10 Dec", 7, "7:30 AM"],
    ["Fri 11", "Fri 11 Dec", 4, "6:30 PM"],
    ["Sat 12", "Sat 12 Dec", 2, "9:00 PM"],
    ["Sun 13", "Sun 13 Dec", 6, "6:00 AM"],
  ] as const;
  const d = DAYS[day];
  return (
    <Screen bg="bgp">
      <Header title="Pick a time" sub="Backfoot Arena · Box cricket" />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 6 }}
      >
        {DAYS.map((x, i) => {
          const on = i === day;
          return (
            <Press
              key={x[0]}
              onPress={() => setDay(i)}
              label={x[1]}
              style={{
                width: 66,
                height: 66,
                borderRadius: 18,
                backgroundColor: on ? t.c.ink : t.c.surface,
                borderWidth: on ? 0 : 1,
                borderColor: t.c.line2,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <T s={15} lh={20} w={700} c={on ? t.c.onink : t.c.ink}>
                {x[0]}
              </T>
              <T s={13} lh={17} w={500} c={on ? t.c.oninks : x[2] ? t.c.sub : t.c.redt}>
                {x[2] ? `${x[2]} free` : "Full"}
              </T>
            </Press>
          );
        })}
      </ScrollView>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {d[2] === 0 ? (
          <View
            style={{
              margin: 16,
              marginBottom: 24,
              padding: 20,
              paddingTop: 28,
              borderRadius: 22,
              backgroundColor: t.c.surface2,
              alignItems: "center",
            }}
          >
            <Icon name="calendar-outline" size={40} c="sub" />
            <T s={21} lh={27} w={700} style={{ marginTop: 14 }}>
              Today is fully booked
            </T>
            <Sub align="center" style={{ marginTop: 6, marginBottom: 16, maxWidth: 290 }}>
              Every net is taken until closing at 11 PM. Tomorrow’s first free time is 6:00 AM.
            </Sub>
            <Btn
              label="See tomorrow"
              kind="soft"
              onPress={() => setDay(1)}
              style={{ alignSelf: "stretch" }}
            />
          </View>
        ) : (
          <View
            style={{
              margin: 16,
              marginBottom: 24,
              padding: 20,
              borderRadius: 22,
              backgroundColor: t.c.surface2,
              gap: 14,
            }}
          >
            <View>
              <T s={21} lh={27} w={700}>
                {d[2]} open times
              </T>
              <Sub>
                {d[1]}, from {d[3]}
              </Sub>
            </View>
            <Btn
              label="See times"
              onPress={() => router.push({ pathname: "/slots", params: { id: "bfa" } })}
            />
          </View>
        )}
        <H2 style={{ marginHorizontal: 16, marginBottom: 10 }}>Free tonight nearby</H2>
        {(
          [
            ["kbt", "Pitch 1 · 8:00 PM · 1.9 km", "₹1,600"],
            ["sky", "Rooftop pitch · 9:30 PM · 2.4 km", "₹1,800"],
          ] as [VenueId, string, string][]
        ).map(([id, line, cost]) => (
          <Inset
            key={id}
            onPress={() => router.push({ pathname: "/venue", params: { id } })}
            style={{
              marginHorizontal: 16,
              marginBottom: 10,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              padding: 10,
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
    </Screen>
  );
}

function useCountdown(start: number, run = true) {
  const [left, setLeft] = useState(start);
  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setLeft((l) => (l > 0 ? l - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [run]);
  return [left, setLeft] as const;
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function Review() {
  const t = useTheme();
  const { draft, pay, cut, set, name, phone } = useStore();
  const [left, setLeft] = useCountdown(296);
  const f = factsOf({ ...draft, cut });
  const offer = OFFERS[0];
  const applied = cut > 0;
  const total = f.costN + FEE - cut;
  const go = () => router.push(pay === "apple" ? "/booked" : "/pending");
  return (
    <Screen>
      <Header
        title="Review booking"
        subNode={
          left > 0 ? (
            <T s={14} lh={19} c="sub">
              Slot held for{" "}
              <T s={14} lh={19} w={700} c="redt" tab>
                {mmss(left)}
              </T>
            </T>
          ) : (
            <T s={14} lh={19} w={600} c="redt">
              Hold ended
            </T>
          )
        }
      />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 130 }}>
        <Card style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <Photo source={photo(draft.id)} radius={12} style={{ width: 84, height: 84 }} />
          <View style={{ flex: 1 }}>
            <T s={14} lh={19} c="sub">
              {f.day}
            </T>
            <T s={20} lh={26} w={700}>
              {f.time}
            </T>
            <T s={15} lh={20} c="sub">
              {f.name}
            </T>
            <T s={15} lh={20} c="sub">
              {f.unit}, {f.area}
            </T>
          </View>
        </Card>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <IconTile name="pricetag" size={40} r={12} c={t.c.redt} bg={t.c.redtint} />
          <View style={{ flex: 1 }}>
            <T s={16} lh={21} w={700}>
              {offer.title}
            </T>
            <T s={14} lh={19} c="sub">
              {applied ? "Applied" : "Code " + offer.code}
            </T>
          </View>
          <Btn
            label={applied ? "Remove" : "Apply"}
            kind="soft"
            small
            onPress={() =>
              set({ cut: applied ? 0 : Math.min(offer.cut, Math.round(f.costN * 0.2)) })
            }
          />
        </Card>
        <Card style={{ gap: 6 }}>
          <H2 style={{ marginBottom: 4 }}>Price</H2>
          <KV k={`${f.unit}, ${f.long}`} v={f.cost} />
          <KV k="Booking fee" v={inr(FEE)} />
          {applied ? <KV k={offer.code} v={`−${inr(cut)}`} c={t.c.green} /> : null}
          <View style={{ height: 1, backgroundColor: t.c.line, marginVertical: 8 }} />
          <KV k="Total" v={inr(total)} strong />
        </Card>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <IconTile name="person" size={40} r={12} />
          <View style={{ flex: 1 }}>
            <T s={16} lh={21} w={600}>
              {name}
            </T>
            <T s={14} lh={19} c="sub">
              {maskPhone(phone)}
            </T>
          </View>
          <T s={15} lh={44} w={600} under onPress={() => router.push("/edit-profile")}>
            Change
          </T>
        </Card>
        <Card style={{ gap: 12 }}>
          <H2>Good to know</H2>
          {(
            [
              [
                "close-circle-outline",
                draft.pick.day === 0 && draft.pick.at - 870 < 240
                  ? "This starts in under 4 hours, so it can’t be refunded."
                  : `Cancel for free until ${clock(draft.pick.at - 240, true)}${draft.pick.day === 0 ? " today" : ""}.`,
              ],
              ["time-outline", "Arrive 10 minutes early to use your full time."],
              ["footsteps-outline", "Wear flat soles or turf shoes. No metal studs."],
            ] as [IconName, string][]
          ).map(([icon, text]) => (
            <View key={text} style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
              <Icon name={icon} size={22} c="ink" />
              <T s={15} lh={20} style={{ flex: 1 }}>
                {text}
              </T>
            </View>
          ))}
        </Card>
        {left === 0 ? (
          <Card style={{ alignItems: "center", gap: 10 }}>
            <H2>Your hold ran out</H2>
            <Sub align="center">
              Times go back on sale after 5 minutes. Pick again to hold it for another 5.
            </Sub>
            <Btn
              label="Pick again"
              kind="soft"
              onPress={() => setLeft(296)}
              style={{ alignSelf: "stretch" }}
            />
          </Card>
        ) : null}
      </ScrollView>
      <FloatBar
        title={PAY_LABEL[pay]}
        sub="Pay with"
        leftCaret
        label={`Pay ${inr(total)}`}
        onLeft={() => router.push("/payment")}
        onPress={left > 0 ? go : () => setLeft(296)}
      />
    </Screen>
  );
}

function PayRow({
  k,
  tile,
  icon,
  title,
  sub,
  chevron,
}: {
  k: PayKey;
  tile?: string;
  icon?: IconName;
  title: string;
  sub?: string;
  chevron?: boolean;
}) {
  const t = useTheme();
  const { pay, set } = useStore();
  return (
    <Press
      onPress={() => {
        set({ pay: k });
        goBack();
      }}
      label={title}
      style={{
        minHeight: 60,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
      }}
    >
      <View
        style={{
          width: 46,
          height: 34,
          borderRadius: 10,
          backgroundColor: t.c.fill,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon ? (
          <Icon name={icon} size={19} c="ink" />
        ) : (
          <T s={14} lh={18} w={800}>
            {tile}
          </T>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <T s={16} lh={21} w={600}>
          {title}
        </T>
        {sub ? (
          <T s={14} lh={18} c="sub">
            {sub}
          </T>
        ) : null}
      </View>
      {chevron ? <Icon name="chevron-forward" size={15} c="sub2" /> : <Radio on={pay === k} />}
    </Press>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <>
      <T
        s={14}
        lh={19}
        w={600}
        c="sub"
        style={{ marginHorizontal: 16, marginBottom: 8, marginTop: 6 }}
      >
        {title}
      </T>
      <View
        style={[
          {
            marginHorizontal: 16,
            marginBottom: 14,
            borderRadius: 22,
            backgroundColor: t.c.surface,
            overflow: "hidden",
            paddingVertical: 4,
          },
          t.card,
        ]}
      >
        {children}
      </View>
    </>
  );
}

export function Payment() {
  return (
    <Screen>
      <Header title="Pay with" />
      <ScrollView contentContainerStyle={{ paddingTop: 6, paddingBottom: 40 }}>
        <Group title="Saved">
          <PayRow k="upi" icon="flash-outline" title="kabir@upi" sub="UPI" />
        </Group>
        <Group title="UPI apps">
          <PayRow k="gpay" tile="G" title="Google Pay" />
          <PayRow k="phonepe" tile="Pe" title="PhonePe" />
          <PayRow k="paytm" tile="Pt" title="Paytm" />
          <PayRow k="cred" tile="C" title="CRED" />
        </Group>
        <Group title="Cards">
          <PayRow k="card" icon="card-outline" title="Add a card" sub="Credit or debit" chevron />
          <PayRow k="apple" tile="A" title="Apple Pay" sub="Eligible cards only" />
        </Group>
        <Group title="Bank">
          <PayRow
            k="bank"
            icon="business-outline"
            title="Net banking"
            sub="All major banks"
            chevron
          />
        </Group>
      </ScrollView>
    </Screen>
  );
}

function Ring({ left, total }: { left: number; total: number }) {
  const t = useTheme();
  const r = 62;
  const len = 2 * Math.PI * r;
  return (
    <View style={{ width: 140, height: 140, alignItems: "center", justifyContent: "center" }}>
      <Svg width={140} height={140} style={{ position: "absolute" }}>
        <Circle cx={70} cy={70} r={r} stroke={t.c.fill2} strokeWidth={6} fill="none" />
        <Circle
          cx={70}
          cy={70}
          r={r}
          stroke={t.c.red}
          strokeWidth={6}
          fill="none"
          strokeDasharray={`${len}`}
          strokeDashoffset={len * (1 - left / total)}
          strokeLinecap="round"
          rotation={-90}
          origin="70,70"
        />
      </Svg>
      <T s={34} lh={38} w={700} tab>
        {mmss(left)}
      </T>
      <T s={14} lh={18} w={500} c="sub">
        left to pay
      </T>
    </View>
  );
}

export function Pending() {
  const top = useTop();
  const { draft, cut } = useStore();
  const f = factsOf({ ...draft, cut });
  const [left] = useCountdown(272);
  useEffect(() => {
    if (left === 0) router.replace("/failed");
  }, [left]);
  return (
    <Screen bg="bgp">
      <View style={{ paddingTop: top, paddingHorizontal: 16 }}>
        <RoundBtn icon="close" label="Close" />
      </View>
      <ScrollView
        contentContainerStyle={{
          alignItems: "center",
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 30,
          gap: 22,
        }}
      >
        <Ring left={left} total={300} />
        <View style={{ alignItems: "center" }}>
          <H1 align="center">Approve the payment</H1>
          <T s={16} lh={23} c="sub" align="center" style={{ marginTop: 6, maxWidth: 320 }}>
            Open your UPI app and approve{" "}
            <T s={16} lh={23} w={600}>
              {f.paid}
            </T>{" "}
            to {f.name}. Come back here when you’re done.
          </T>
        </View>
        <View style={{ alignSelf: "stretch" }}>
          <VenueLine
            when={f.when}
            id={f.name}
            place={`${f.unit}, ${f.area}`}
            img={photo(draft.id)}
          />
        </View>
        <T s={14} lh={20} c="sub" align="center">
          {f.unit} is held for you until the time runs out.
        </T>
      </ScrollView>
      <Footer>
        <Btn label="I’ve paid" onPress={() => router.replace("/booked")} />
        <Btn label="Pay another way" kind="ghost" onPress={() => router.push("/payment")} />
      </Footer>
    </Screen>
  );
}

export function Failed() {
  const { draft } = useStore();
  const f = factsOf(draft);
  return (
    <Screen bg="bgp">
      <ScrollView
        contentContainerStyle={{
          alignItems: "center",
          paddingHorizontal: 16,
          paddingTop: 140,
          gap: 26,
          paddingBottom: 30,
        }}
      >
        <View style={{ alignItems: "center" }}>
          <Icon name="alert-circle" size={76} c="red" />
          <H1 align="center" style={{ marginTop: 18 }}>
            Payment didn’t go through
          </H1>
          <T s={16} lh={23} c="sub" align="center" style={{ marginTop: 6, maxWidth: 310 }}>
            Nothing is booked yet. Your slot is still held for a few minutes, so you can try again.
          </T>
        </View>
        <View style={{ alignSelf: "stretch" }}>
          <VenueLine
            when={f.when}
            id={f.name}
            place={`${f.unit}, ${f.area}`}
            img={photo(draft.id)}
          />
        </View>
        <T s={14} lh={20} c="sub" align="center" style={{ maxWidth: 320, marginTop: -10 }}>
          If money left your account, it comes back on its own. Banks usually take 3 to 5 working
          days.
        </T>
      </ScrollView>
      <Footer>
        <Btn label="Try again" onPress={() => router.replace("/pending")} />
        <Btn label="Pay another way" kind="ghost" onPress={() => router.replace("/review")} />
      </Footer>
    </Screen>
  );
}

function Step({
  dot,
  title,
  sub,
  last,
}: {
  dot: string;
  title: string;
  sub: string;
  last?: boolean;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", gap: 14 }}>
      <View style={{ width: 12, alignItems: "center" }}>
        <View
          style={{ marginTop: 5, width: 12, height: 12, borderRadius: 6, backgroundColor: dot }}
        />
        {last ? null : (
          <View
            style={{
              flex: 1,
              width: 2,
              backgroundColor: t.c.line2,
              marginTop: 2,
              marginBottom: -12,
            }}
          />
        )}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : 14 }}>
        <T s={15} lh={21} w={600}>
          {title}
        </T>
        <T s={14} lh={19} c="sub">
          {sub}
        </T>
      </View>
    </View>
  );
}

export function LatePaid() {
  const t = useTheme();
  return (
    <Screen bg="bgp">
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 92,
          paddingBottom: 40,
          gap: 22,
        }}
      >
        <View style={{ alignItems: "center" }}>
          <Icon name="alert-circle" size={64} c="amber" />
          <H1 align="center" style={{ marginTop: 18 }}>
            Your payment came in late
          </H1>
          <T s={16} lh={23} c="sub" align="center" style={{ marginTop: 6, maxWidth: 320 }}>
            The 5-minute hold ended before your payment reached Backfoot Arena, so nothing was
            booked. All of it is coming back to you.
          </T>
        </View>
        <Inset style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 14 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              paddingBottom: 12,
              borderBottomWidth: 1,
              borderBottomColor: t.c.line,
            }}
          >
            <Photo source={photo("bfa")} radius={10} style={{ width: 48, height: 48 }} />
            <View style={{ flex: 1 }}>
              <T s={16} lh={22} w={700}>
                Today, 7 – 8 PM
              </T>
              <T s={15} lh={20} c="sub">
                Backfoot Arena, Net 2
              </T>
            </View>
            <T s={17} lh={22} w={700}>
              ₹1,220
            </T>
          </View>
          <View>
            <Step dot={t.c.sub2} title="Hold ended" sub="2:30 PM" />
            <Step dot={t.c.amber} title="Payment arrived" sub="2:31 PM, one minute late" />
            <Step
              dot={t.c.green}
              title="Full refund started"
              sub="Back in your account in 3 to 5 working days"
              last
            />
          </View>
        </Inset>
      </ScrollView>
      <Footer>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            paddingBottom: 8,
          }}
        >
          <Icon name="checkmark-circle" size={16} c="green" />
          <T s={14} lh={19} w={600} c="green">
            Net 2 at 7 PM is still free
          </T>
        </View>
        <Btn label="Book it again" onPress={() => router.replace("/review")} />
        <Btn
          label="Pick another time"
          kind="ghost"
          onPress={() => router.replace({ pathname: "/slots", params: { id: "bfa" } })}
        />
      </Footer>
    </Screen>
  );
}

export function Ticket({
  id,
  title,
  place,
  label,
  when,
  code,
  foot,
  children,
  actions,
}: {
  id: VenueId;
  title: string;
  place: string;
  label: string;
  when: string;
  code: string;
  foot: string;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={[{ borderRadius: 22, backgroundColor: t.c.surface, overflow: "hidden" }, t.card]}>
      <View style={{ height: 150, backgroundColor: "#14181C" }}>
        <Photo source={photo(id)} style={{ position: "absolute", width: "100%", height: 150 }} />
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 90,
            backgroundColor: "rgba(0,0,0,0.38)",
          }}
        />
        {children}
        <View style={{ position: "absolute", left: 16, bottom: 14 }}>
          <T s={21} lh={26} w={700} c="#FFFFFF">
            {title}
          </T>
          <T s={14} lh={19} c="rgba(255,255,255,0.86)">
            {place}
          </T>
        </View>
      </View>
      <View style={{ padding: 16, paddingBottom: 18 }}>
        <T s={13} lh={17} w={600} c="sub" style={{ textTransform: "uppercase" }}>
          {label}
        </T>
        <T s={21} lh={27} w={700}>
          {when}
        </T>
        <View
          style={{
            marginVertical: 14,
            marginHorizontal: -16,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <View
            style={{
              width: 16,
              height: 24,
              borderTopRightRadius: 12,
              borderBottomRightRadius: 12,
              backgroundColor: t.c.bg,
            }}
          />
          <View
            style={{
              flex: 1,
              height: 0,
              borderTopWidth: 1.5,
              borderStyle: "dashed",
              borderColor: t.c.line2,
              marginHorizontal: 6,
            }}
          />
          <View
            style={{
              width: 16,
              height: 24,
              borderTopLeftRadius: 12,
              borderBottomLeftRadius: 12,
              backgroundColor: t.c.bg,
            }}
          />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <QR value={`YOORKER-${code}`} size={84} />
          <View>
            <T s={14} lh={19} c="sub">
              Show at the gate
            </T>
            <T s={26} lh={32} w={700}>
              {code}
            </T>
            <T s={14} lh={19} c="sub">
              {foot}
            </T>
          </View>
        </View>
        {actions}
      </View>
    </View>
  );
}

export function Booked() {
  const t = useTheme();
  const top = useTop();
  const { draft, cut, pay, set } = useStore();
  const f = factsOf({ ...draft, cut, by: PAY_LABEL[pay] });
  useEffect(() => {
    set({ booking: { ...draft, cut, by: PAY_LABEL[pay] }, cancelled: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Screen bg="bg">
      <ScrollView
        contentContainerStyle={{ paddingTop: top + 20, paddingHorizontal: 16, paddingBottom: 30 }}
      >
        <View style={{ alignItems: "center" }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: t.c.greent,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="checkmark" size={30} c="green" />
          </View>
          <T s={30} lh={36} w={700} style={{ marginTop: 16 }}>
            You’re booked
          </T>
          <T s={15} lh={20} c="sub">
            Paid {f.paid} by {f.by}
          </T>
        </View>
        <View style={{ marginTop: 22 }}>
          <Ticket
            id={draft.id}
            title={f.name}
            place={`${f.unit}, ${f.area}`}
            label="When"
            when={f.when}
            code={f.code}
            foot="Works without internet"
          />
        </View>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
          {(
            [
              ["calendar-outline", "Calendar", () => Linking.openURL("calshow:")],
              [
                "navigate",
                "Directions",
                () =>
                  Linking.openURL(
                    `https://maps.google.com/?q=${encodeURIComponent(V[draft.id].address)}`,
                  ),
              ],
              ["person-add-outline", "Invite", () => router.push("/invite")],
            ] as [IconName, string, () => void][]
          ).map(([icon, label, fn]) => (
            <Inset
              key={label}
              onPress={fn}
              style={{
                flex: 1,
                height: 84,
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <Icon name={icon} size={22} c="ink" />
              <T s={15} lh={20} w={600}>
                {label}
              </T>
            </Inset>
          ))}
        </View>
      </ScrollView>
      <Footer>
        <Btn label="Done" onPress={() => router.replace("/bookings")} />
      </Footer>
    </Screen>
  );
}

export function shareInvite(msg: string) {
  return Share.share({ message: msg });
}
