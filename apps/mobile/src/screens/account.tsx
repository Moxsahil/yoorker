import { router } from "expo-router";
import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "../icons";
import { Sheet } from "../kit";
import { face, radius, type, useTheme } from "../theme";
import {
  Avatar,
  Badge,
  Banner,
  Btn,
  Field,
  Group,
  GroupLabel,
  IconBtn,
  Input,
  NavBar,
  Row,
  Screen,
  ScrollView,
  Seg,
  Toggle,
  Txt,
  back,
  go,
} from "../ui";

export function Settings() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [on, setOn] = useState<Record<string, boolean>>({
    remind: true,
    split: true,
    offers: false,
  });
  const flip = (k: string) => setOn((o) => ({ ...o, [k]: !o[k] }));
  return (
    <Screen bg="surface">
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Settings" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 60, gap: 22 }}>
        <View style={{ marginTop: 8 }}>
          <GroupLabel>Appearance</GroupLabel>
          <Seg
            items={[
              ["system", "Automatic"],
              ["light", "Light"],
              ["dark", "Dark"],
            ]}
            value={t.mode}
            onChange={t.setMode}
          />
          <Txt v="caption" c="ink2" style={{ marginTop: 8, paddingHorizontal: 4 }}>
            Automatic follows your phone&apos;s light and dark setting.
          </Txt>
        </View>
        <View>
          <GroupLabel>Notifications</GroupLabel>
          <Group>
            <Row
              first
              title="Booking updates"
              sub="Confirmations and changes. Always on."
              right={<Badge label="On" />}
            />
            <Row
              title="Game reminders"
              sub="Two hours before you play"
              right={
                <Toggle on={on.remind} onChange={() => flip("remind")} label="Game reminders" />
              }
            />
            <Row
              title="Split payments"
              sub="When friends pay their share"
              right={<Toggle on={on.split} onChange={() => flip("split")} label="Split payments" />}
            />
            <Row
              title="Offers"
              sub="Discounts near you, at most once a week"
              right={<Toggle on={on.offers} onChange={() => flip("offers")} label="Offers" />}
            />
          </Group>
        </View>
        <View>
          <GroupLabel>Language</GroupLabel>
          <Group>
            <Row
              first
              icon="translate"
              title="App language"
              value="English"
              chevron
              onPress={() => undefined}
            />
          </Group>
        </View>
        <View>
          <GroupLabel>About</GroupLabel>
          <Group>
            <Row first title="Terms of use" chevron onPress={() => undefined} />
            <Row title="Privacy policy" chevron onPress={() => undefined} />
            <Row title="Version" value="1.0 · preview" />
          </Group>
        </View>
        {__DEV__ && (
          <View>
            <GroupLabel>Development</GroupLabel>
            <Group>
              <Row
                first
                icon="list"
                title="All screens"
                chevron
                onPress={() => router.push("/screens")}
              />
            </Group>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

export function EditProfile() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("Arjun Kapoor");
  const [phone, setPhone] = useState("98765 43210");
  const [email, setEmail] = useState("arjun@gmail.com");
  const [ask, setAsk] = useState(false);
  const changed = name !== "Arjun Kapoor" || phone !== "98765 43210" || email !== "arjun@gmail.com";
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar
          title="Edit profile"
          right={<Btn label="Save" kind="ghost" size="sm" disabled={!changed} onPress={back} />}
        />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 60, gap: 18 }}
      >
        <View style={{ alignItems: "center", marginTop: 8, gap: 10 }}>
          <View>
            <Avatar initials="AK" size={88} />
            <View
              style={{
                position: "absolute",
                right: -2,
                bottom: -2,
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: t.c.ink,
                borderWidth: 3,
                borderColor: t.c.canvas,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="camera" size={15} color={t.c.canvas} />
            </View>
          </View>
          <Txt v="label" c="brand">
            Add a photo
          </Txt>
        </View>
        <Field label="Name">
          <Input value={name} onChangeText={setName} />
        </Field>
        <Field label="Mobile number" hint="Venues call this if anything changes with your booking.">
          <Input
            value={phone}
            onChangeText={setPhone}
            prefix="+91"
            keyboardType="phone-pad"
            maxLength={11}
          />
        </Field>
        <Field label="Email, for receipts">
          <Input value={email} onChangeText={setEmail} keyboardType="email-address" />
        </Field>
        <Pressable
          onPress={() => setAsk(true)}
          style={{ alignSelf: "center", padding: 12, marginTop: 12 }}
        >
          <Txt v="label" c="danger" style={{ fontSize: 16 }}>
            Delete account
          </Txt>
        </Pressable>
      </ScrollView>
      {ask && (
        <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }}>
          <Sheet
            title="Delete your account?"
            onClose={() => setAsk(false)}
            footer={
              <>
                <Btn
                  label="Delete account"
                  kind="dangerOutline"
                  block
                  onPress={() => go("signin")}
                />
                <Btn label="Keep my account" kind="ghost" block onPress={() => setAsk(false)} />
              </>
            }
          >
            <View style={{ paddingHorizontal: 20, gap: 12 }}>
              <Txt c="ink2">
                You&apos;ll lose your bookings, saved venues and offers. This can&apos;t be undone.
              </Txt>
              <Banner
                tone="warning"
                text="You have 2 upcoming bookings, and deleting won't refund them. Cancel those first."
              />
            </View>
          </Sheet>
        </View>
      )}
    </Screen>
  );
}

const FAQ = [
  [
    "How do refunds work?",
    "Cancel more than 6 hours before and everything comes back. Between 2 and 6 hours you get half. Refunds go back the way you paid, usually in 3 to 5 working days.",
  ],
  [
    "Can I move my booking?",
    "Yes, for free up to 6 hours before you play, if another slot at the same venue is open. Open the booking and tap Move to another time.",
  ],
  [
    "What if it rains?",
    "If rain or a power cut stops play, the venue gives you credit for the unplayed time. Open the booking and tap Get help if they don't.",
  ],
  [
    "How does splitting work?",
    "You pay the venue in full. Each friend pays their share in the app and it comes straight back to you.",
  ],
  [
    "The venue says I'm not booked",
    "Show the QR code in Bookings. If it still doesn't scan, call us and we'll sort it out with the venue on the spot.",
  ],
];

export function Help() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Screen bg="surface">
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Help" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 60, gap: 22 }}>
        <View style={{ marginTop: 8 }}>
          <GroupLabel>About this booking</GroupLabel>
          <Group>
            <Row
              first
              icon="ticket"
              title="Kickback Turf · Tonight, 6 PM"
              sub="Pitch A · booking ref YRK-7K2M"
              chevron
              onPress={() => go("booking")}
            />
          </Group>
        </View>
        <View>
          <GroupLabel>Common questions</GroupLabel>
          <Group>
            {FAQ.map(([q, a], i) => (
              <Pressable
                key={q}
                onPress={() => setOpen(open === i ? null : i)}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: t.c.line,
                  gap: 8,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <Txt v="label" style={{ flex: 1, fontSize: 16 }}>
                    {q}
                  </Txt>
                  <Icon
                    name={open === i ? "caret-down" : "caret-right"}
                    size={18}
                    color={t.c.ink2}
                  />
                </View>
                {open === i && <Txt c="ink2">{a}</Txt>}
              </Pressable>
            ))}
          </Group>
        </View>
        <View>
          <GroupLabel>Talk to us</GroupLabel>
          <Group style={{ padding: 16, gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Btn label="Chat" icon="chat" kind="secondary" size="md" style={{ flex: 1 }} />
              <Btn label="Call" icon="phone" kind="secondary" size="md" style={{ flex: 1 }} />
            </View>
            <Txt v="caption" c="ink2" center>
              Every day, 6 AM to midnight. Usually under 2 minutes.
            </Txt>
          </Group>
        </View>
      </ScrollView>
    </Screen>
  );
}

export function PaymentMethods() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [def, setDef] = useState("arjun@okaxis");
  const [cards, setCards] = useState(["4242"]);
  return (
    <Screen bg="surface">
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Payment methods" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 60, gap: 22 }}>
        <View style={{ marginTop: 8 }}>
          <GroupLabel>UPI</GroupLabel>
          <Group>
            {["arjun@okaxis", "arjun@ybl"].map((id, i) => (
              <Row
                key={id}
                first={i === 0}
                icon="wallet"
                title={id}
                right={def === id ? <Badge tone="success" label="Default" /> : undefined}
                onPress={() => setDef(id)}
              />
            ))}
            <Row icon="plus" title="Add a UPI ID" onPress={() => undefined} />
          </Group>
          <Txt v="caption" c="ink2" style={{ marginTop: 8, paddingHorizontal: 4 }}>
            Tap one to make it your default. UPI apps on this phone show up on their own when you
            pay.
          </Txt>
        </View>
        <View>
          <GroupLabel>Cards</GroupLabel>
          <Group>
            {cards.map((c, i) => (
              <Row
                key={c}
                first={i === 0}
                icon="card"
                title={`Visa •••• ${c}`}
                sub="Expires 08/29"
                right={<Btn label="Remove" kind="danger" size="sm" onPress={() => setCards([])} />}
              />
            ))}
            <Row
              first={cards.length === 0}
              icon="plus"
              title="Add a card"
              onPress={() => setCards(["4242"])}
            />
          </Group>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 8, paddingHorizontal: 4 }}>
            <Icon name="shield" size={14} color={t.c.ink2} />
            <Txt v="caption" c="ink2" style={{ flex: 1 }}>
              Cards are saved by Razorpay, our payment partner. Yoorker never sees your full card
              number.
            </Txt>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const REFUNDS = [
  {
    id: "r1",
    amount: "₹1,320",
    what: "Kickback Turf · Thu 18 Dec",
    why: "You cancelled",
    status: "On the way · by Mon 22 Dec",
    done: false,
  },
  {
    id: "r2",
    amount: "₹1,420",
    what: "Backfoot Arena · Wed 10 Dec",
    why: "Venue cancelled",
    status: "Refunded Mon 15 Dec",
    done: true,
  },
  {
    id: "r3",
    amount: "₹600",
    what: "Smash Hall · Sat 29 Nov",
    why: "You cancelled, 3 hours before",
    status: "Refunded half · Wed 3 Dec",
    done: true,
  },
];

export function Refunds() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Screen bg="surface">
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Refunds" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 60, gap: 12 }}>
        <Txt c="ink2" style={{ marginTop: 8, marginBottom: 4 }}>
          Refunds go back the way you paid. Banks usually take 3 to 5 working days. If one
          hasn&apos;t arrived by its date, give your bank the refund ref.
        </Txt>
        {REFUNDS.map((r) => (
          <Pressable key={r.id} onPress={() => go("refund")}>
            <Group style={{ padding: 16, gap: 6 }}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Txt v="title3" num style={{ fontFamily: face(700) }}>
                  {r.amount}
                </Txt>
                <Badge
                  tone={r.done ? "success" : "info"}
                  label={r.done ? "Refunded" : "On the way"}
                />
              </View>
              <Txt v="label">{r.what}</Txt>
              <Txt v="caption" c="ink2">
                {r.why} · {r.status}
              </Txt>
              {!r.done && (
                <View
                  style={{
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: t.c.fill,
                    marginTop: 6,
                    overflow: "hidden",
                  }}
                >
                  <View
                    style={{
                      width: "66%",
                      height: "100%",
                      borderRadius: 3,
                      backgroundColor: t.c.info,
                    }}
                  />
                </View>
              )}
            </Group>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

const PEOPLE = [
  ["RS", "Rohan Sharma", 12, 1],
  ["AD", "Aditi Desai", 9, 4],
  ["KM", "Kabir Malhotra", 7, 2],
  ["IM", "Ishaan Mehra", 6, 2],
  ["MI", "Meera Iyer", 5, 3],
  ["NK", "Neha Kapoor", 4, 3],
] as const;

export function Players() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const [gone, setGone] = useState<string[]>([]);
  const list = PEOPLE.filter(
    (p) => !gone.includes(p[0]) && p[1].toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <Screen>
      <View style={{ paddingTop: insets.top }}>
        <NavBar title="Players you invite" />
      </View>
      <View style={{ paddingHorizontal: 20, paddingTop: 4 }}>
        <View
          style={{
            height: 44,
            borderRadius: radius.full,
            backgroundColor: t.c.fill,
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 14,
            gap: 8,
          }}
        >
          <Icon name="search" size={18} color={t.c.ink2} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search players"
            placeholderTextColor={t.c.ink2}
            selectionColor={t.c.brand}
            style={[type.body, { flex: 1, color: t.c.ink }]}
          />
        </View>
        <Txt v="caption" c="ink2" style={{ marginTop: 10 }}>
          People land here when they join a game you invited them to. They show up first when you
          split your next booking.
        </Txt>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 60 }}
      >
        {list.length ? (
          <Group>
            {list.map(([id, name, games, tone], i) => (
              <Row
                key={id}
                first={i === 0}
                lead={<Avatar initials={id} tone={tone} />}
                title={name}
                sub={`${games} games together`}
                right={
                  <IconBtn
                    name="x"
                    label={`Remove ${name}`}
                    kind="plain"
                    small
                    color={t.c.ink2}
                    onPress={() => setGone((g) => [...g, id])}
                  />
                }
              />
            ))}
          </Group>
        ) : (
          <Txt c="ink2" center style={{ marginTop: 30 }}>
            Nobody by that name yet.
          </Txt>
        )}
      </ScrollView>
    </Screen>
  );
}
