import Ionicons from "@expo/vector-icons/Ionicons";
import { BlurView } from "expo-blur";
import { Image, type ImageProps } from "expo-image";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ComponentProps, ReactNode } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewProps,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import { family, useTheme, type Colors, type Weight } from "@/theme";

import { LOGO_D, LOGO_SEAMS } from "./logo-paths";

type ColorKey = keyof Colors;
const pick = (c: Colors, v?: ColorKey | string) =>
  v ? ((c as Record<string, string>)[v] ?? v) : c.ink;

export type TProps = {
  children?: ReactNode;
  s?: number;
  lh?: number;
  w?: Weight;
  c?: ColorKey | string;
  align?: TextStyle["textAlign"];
  lines?: number;
  style?: StyleProp<TextStyle>;
  strike?: boolean;
  under?: boolean;
  tab?: boolean;
  onPress?: () => void;
};

export function T({
  children,
  s = 16,
  lh,
  w = 400,
  c,
  align,
  lines,
  style,
  strike,
  under,
  tab,
  onPress,
}: TProps) {
  const { c: col } = useTheme();
  return (
    <Text
      onPress={onPress}
      numberOfLines={lines}
      allowFontScaling={false}
      style={[
        {
          fontFamily: family(w),
          fontSize: s,
          lineHeight: lh ?? Math.round(s * 1.35),
          color: pick(col, c),
          textAlign: align,
          textDecorationLine: strike ? "line-through" : under ? "underline" : "none",
          fontVariant: tab ? ["tabular-nums"] : undefined,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export const H1 = (p: TProps) => <T s={28} lh={34} w={700} {...p} />;
export const H2 = (p: TProps) => <T s={18} lh={24} w={700} {...p} />;
export const Sub = (p: TProps) => <T s={16} lh={22} c="sub" {...p} />;
export const Small = (p: TProps) => <T s={14} lh={19} c="sub" {...p} />;

export type IconName = ComponentProps<typeof Ionicons>["name"];

export function Icon({
  name,
  size = 20,
  c,
  style,
}: {
  name: IconName;
  size?: number;
  c?: ColorKey | string;
  style?: StyleProp<TextStyle>;
}) {
  const { c: col } = useTheme();
  return <Ionicons name={name} size={size} color={pick(col, c)} style={style} />;
}

export function useTop() {
  const insets = useSafeAreaInsets();
  return Math.max(insets.top, 20) + 4;
}

export function useBottom() {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 14);
}

export function Screen({
  bg = "bg",
  children,
  style,
}: {
  bg?: "bg" | "bgp" | "surface";
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  return (
    <View style={[{ flex: 1, backgroundColor: t.c[bg] }, style]}>
      <StatusBar style={t.name === "dark" ? "light" : "dark"} />
      {children}
    </View>
  );
}

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

export function Press({
  onPress,
  children,
  style,
  label,
  disabled,
  hitSlop,
}: {
  onPress?: () => void;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  label?: string;
  disabled?: boolean;
  hitSlop?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={label}
      hitSlop={hitSlop}
      style={({ pressed }) => [style, pressed && onPress ? { opacity: 0.72 } : null]}
    >
      {children}
    </Pressable>
  );
}

export function RoundBtn({
  icon = "chevron-back",
  onPress = goBack,
  label = "Back",
  glass,
  size = 44,
}: {
  icon?: IconName;
  onPress?: () => void;
  label?: string;
  glass?: boolean;
  size?: number;
}) {
  const { c } = useTheme();
  const inner = <Icon name={icon} size={icon === "close" ? 22 : 21} c="ink" />;
  if (glass)
    return (
      <Press onPress={onPress} label={label}>
        <Glass
          radius={size / 2}
          style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
        >
          {inner}
        </Glass>
      </Press>
    );
  return (
    <Press
      onPress={onPress}
      label={label}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c.fill,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {inner}
    </Press>
  );
}

export function Header({
  title,
  sub,
  subNode,
  right,
  back = "chevron-back",
  onBack,
  bare,
}: {
  title?: string;
  sub?: string;
  subNode?: ReactNode;
  right?: ReactNode;
  back?: IconName | null;
  onBack?: () => void;
  bare?: boolean;
}) {
  const top = useTop();
  return (
    <View
      style={{
        paddingTop: top,
        paddingHorizontal: 16,
        paddingBottom: 10,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: bare ? "transparent" : undefined,
      }}
    >
      <View style={{ flex: 1, alignItems: "flex-start" }}>
        {back ? (
          <RoundBtn icon={back} onPress={onBack} label={back === "close" ? "Close" : "Back"} />
        ) : null}
      </View>
      <View style={{ maxWidth: 240, alignItems: "center" }}>
        {title ? (
          <T s={17} lh={22} w={700} lines={1}>
            {title}
          </T>
        ) : null}
        {sub ? (
          <T s={14} lh={19} c="sub" lines={1}>
            {sub}
          </T>
        ) : null}
        {subNode}
      </View>
      <View style={{ flex: 1, alignItems: "flex-end" }}>{right}</View>
    </View>
  );
}

type BtnKind = "primary" | "off" | "soft" | "ghost" | "ink" | "outline" | "white";

export function Btn({
  label,
  onPress,
  kind = "primary",
  icon,
  style,
  h,
  small,
  textStyle,
}: {
  label: string;
  onPress?: () => void;
  kind?: BtnKind;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  h?: number;
  small?: boolean;
  textStyle?: StyleProp<TextStyle>;
}) {
  const { c } = useTheme();
  const bg = {
    primary: c.red,
    off: c.fill2,
    soft: c.fill,
    ghost: "transparent",
    ink: c.ink,
    outline: "transparent",
    white: "#FFFFFF",
  }[kind];
  const fg = {
    primary: "#FFFFFF",
    off: c.sub,
    soft: c.ink,
    ghost: c.ink,
    ink: c.onink,
    outline: c.ink,
    white: "#111318",
  }[kind];
  const height =
    h ?? (small ? 44 : kind === "primary" || kind === "off" || kind === "ink" ? 54 : 50);
  return (
    <Press
      onPress={kind === "off" ? undefined : onPress}
      label={label}
      style={[
        {
          height,
          borderRadius: height / 2,
          backgroundColor: bg,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: 8,
          paddingHorizontal: small ? 16 : 18,
          borderWidth: kind === "outline" ? 1 : 0,
          borderColor: c.line2,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={18} c={fg} /> : null}
      <T
        s={small ? 15 : kind === "primary" || kind === "off" || kind === "ink" ? 17 : 16}
        lh={22}
        w={600}
        c={fg}
        style={textStyle}
      >
        {label}
      </T>
    </Press>
  );
}

export function Card({
  children,
  style,
  pad = 16,
  onPress,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  pad?: number;
  onPress?: () => void;
}) {
  const t = useTheme();
  const s: StyleProp<ViewStyle> = [
    {
      marginHorizontal: 16,
      marginBottom: 12,
      padding: pad,
      borderRadius: 22,
      backgroundColor: t.c.surface,
    },
    t.card,
    style,
  ];
  if (onPress)
    return (
      <Press onPress={onPress} style={s}>
        {children}
      </Press>
    );
  return <View style={s}>{children}</View>;
}

export function Inset({
  children,
  style,
  onPress,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const { c } = useTheme();
  const s: StyleProp<ViewStyle> = [
    {
      padding: 12,
      borderRadius: 18,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.line,
    },
    style,
  ];
  if (onPress)
    return (
      <Press onPress={onPress} style={s}>
        {children}
      </Press>
    );
  return <View style={s}>{children}</View>;
}

export function Pill({
  text,
  fg,
  bg,
  style,
}: {
  text: string;
  fg?: string;
  bg?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  return (
    <View
      style={[
        {
          paddingHorizontal: 10,
          paddingTop: 4,
          paddingBottom: 3,
          borderRadius: 999,
          backgroundColor: bg ?? c.fill,
          alignSelf: "flex-start",
        },
        style,
      ]}
    >
      <T s={13} lh={17} w={600} c={fg ?? c.ink}>
        {text}
      </T>
    </View>
  );
}

export function Chip({
  label,
  on,
  onPress,
  h = 36,
  style,
}: {
  label: string;
  on?: boolean;
  onPress?: () => void;
  h?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  return (
    <Press
      onPress={onPress}
      label={label}
      style={[
        {
          height: h,
          paddingHorizontal: 14,
          borderRadius: h / 2,
          backgroundColor: on ? c.ink : c.fill,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <T s={15} lh={20} w={600} c={on ? c.onink : c.ink}>
        {label}
      </T>
    </Press>
  );
}

export function Seg({
  items,
  at,
  onPick,
  style,
}: {
  items: string[];
  at: number;
  onPick: (i: number) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          flexDirection: "row",
          backgroundColor: t.c.fill2,
          borderRadius: 26,
          padding: 3,
          height: 50,
        },
        style,
      ]}
    >
      {items.map((it, i) => (
        <Press
          key={it}
          onPress={() => onPick(i)}
          label={it}
          style={[
            { flex: 1, borderRadius: 23, alignItems: "center", justifyContent: "center" },
            i === at ? [{ backgroundColor: t.c.seg }, t.card] : null,
          ]}
        >
          <T s={15} lh={20} w={600}>
            {it}
          </T>
        </Press>
      ))}
    </View>
  );
}

export function Toggle({
  on,
  onPress,
  label,
}: {
  on: boolean;
  onPress: () => void;
  label: string;
}) {
  const { c } = useTheme();
  return (
    <Press
      onPress={onPress}
      label={label}
      style={{ width: 52, height: 44, justifyContent: "center" }}
    >
      <View
        style={{
          width: 52,
          height: 32,
          borderRadius: 16,
          padding: 2,
          backgroundColor: on ? c.green : c.switchoff,
          alignItems: on ? "flex-end" : "flex-start",
        }}
      >
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            backgroundColor: "#FFFFFF",
            shadowColor: "#000",
            shadowOpacity: 0.2,
            shadowRadius: 3,
            shadowOffset: { width: 0, height: 1 },
            elevation: 2,
          }}
        />
      </View>
    </Press>
  );
}

export function Radio({ on }: { on: boolean }) {
  const { c } = useTheme();
  return (
    <View
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: on ? 7 : 1.5,
        borderColor: on ? c.red : c.sub2,
        backgroundColor: on ? "#FFFFFF" : "transparent",
      }}
    />
  );
}

export function Check({ on, size = 24 }: { on: boolean; size?: number }) {
  const { c } = useTheme();
  if (!on) return <View style={{ width: size, height: size }} />;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c.red,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name="checkmark" size={size * 0.62} c="#FFFFFF" />
    </View>
  );
}

export function Avatar({
  text,
  size = 44,
  bg,
  fg,
}: {
  text: string;
  size?: number;
  bg?: string;
  fg?: string;
}) {
  const { c } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg ?? c.fill2,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <T s={size * 0.33} lh={size * 0.42} w={700} c={fg ?? (bg ? "#FFFFFF" : c.ink)}>
        {text}
      </T>
    </View>
  );
}

export function Stars({ n, size = 14, c: color }: { n: number; size?: number; c?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", gap: 2 }} accessibilityLabel={`${n} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((k) => (
        <Ionicons
          key={k}
          name="star"
          size={size}
          color={k <= Math.round(n) ? (color ?? c.amber) : c.fill2}
        />
      ))}
    </View>
  );
}

export function Glass({
  children,
  style,
  radius = 22,
  intensity = 40,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  intensity?: number;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          borderRadius: radius,
          overflow: "hidden",
          borderWidth: StyleSheet.hairlineWidth * 2,
          borderColor: t.c.glassEdge,
        },
        t.lift,
        style,
      ]}
    >
      <BlurView
        intensity={intensity}
        tint={t.name === "dark" ? "systemChromeMaterialDark" : "systemChromeMaterialLight"}
        blurMethod="dimezisBlurViewSdk31Plus"
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: Platform.OS === "android" ? t.c.surface : t.c.glass,
            opacity: Platform.OS === "android" ? 0.92 : 1,
          },
        ]}
      />
      {children}
    </View>
  );
}

export function Photo({
  source,
  style,
  radius = 0,
  ...rest
}: { source: number; style?: ImageProps["style"]; radius?: number } & Omit<
  ImageProps,
  "source" | "style"
>) {
  return (
    <Image
      source={source}
      style={[{ borderRadius: radius }, style as object]}
      contentFit="cover"
      transition={120}
      {...rest}
    />
  );
}

export function Row({
  icon,
  tile,
  label,
  sub,
  value,
  onPress,
  chevron = true,
  danger,
  last,
  h = 54,
  right,
}: {
  icon?: IconName;
  tile?: string;
  label: string;
  sub?: string;
  value?: string;
  onPress?: () => void;
  chevron?: boolean;
  danger?: boolean;
  last?: boolean;
  h?: number;
  right?: ReactNode;
}) {
  const { c } = useTheme();
  return (
    <Press
      onPress={onPress}
      label={label}
      style={{
        minHeight: h,
        paddingHorizontal: 16,
        paddingVertical: 8,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
      }}
    >
      {icon ? (
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 9,
            backgroundColor: tile ?? c.fill,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name={icon} size={18} c={tile ? "#FFFFFF" : c.ink} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <T s={16} lh={22} w={500} c={danger ? c.redt : c.ink}>
          {label}
        </T>
        {sub ? (
          <T s={13} lh={18} c="sub">
            {sub}
          </T>
        ) : null}
      </View>
      {value ? (
        <T s={15} lh={20} c="sub">
          {value}
        </T>
      ) : null}
      {right}
      {chevron ? <Icon name="chevron-forward" size={15} c="sub2" /> : null}
      {last ? null : null}
    </Press>
  );
}

export function Divider({ inset = 0, style }: { inset?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View
      style={[
        { height: StyleSheet.hairlineWidth * 2, backgroundColor: c.line, marginLeft: inset },
        style,
      ]}
    />
  );
}

export function KV({
  k,
  v,
  strong,
  c: color,
}: {
  k: string;
  v: string;
  strong?: boolean;
  c?: string;
}) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
      <T
        s={strong ? 17 : 15}
        lh={strong ? 24 : 22}
        w={strong ? 700 : 400}
        c={strong ? "ink" : "sub"}
      >
        {k}
      </T>
      <T
        s={strong ? 17 : 15}
        lh={strong ? 24 : 22}
        w={strong ? 700 : 400}
        c={color ?? (strong ? "ink" : "sub")}
      >
        {v}
      </T>
    </View>
  );
}

export function Scroll({
  children,
  bottom = 40,
  style,
  contentStyle,
  ...rest
}: {
  children: ReactNode;
  bottom?: number;
  contentStyle?: StyleProp<ViewStyle>;
} & ScrollViewProps) {
  return (
    <ScrollView
      style={[{ flex: 1 }, style]}
      contentContainerStyle={[{ paddingTop: 6, paddingBottom: bottom }, contentStyle]}
      showsVerticalScrollIndicator={false}
      {...rest}
    >
      {children}
    </ScrollView>
  );
}

export function Footer({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const bottom = useBottom();
  return (
    <View
      style={[
        {
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: bottom + 8,
          backgroundColor: c.bgp,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: c.line,
          gap: 4,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function FloatBar({
  title,
  sub,
  label,
  onPress,
  onLeft,
  leftCaret,
}: {
  title: string;
  sub: string;
  label: string;
  onPress?: () => void;
  onLeft?: () => void;
  leftCaret?: boolean;
}) {
  const bottom = useBottom();
  return (
    <View style={{ position: "absolute", left: 12, right: 12, bottom: bottom + 4 }}>
      <Glass
        radius={36}
        style={{
          height: 72,
          flexDirection: "row",
          alignItems: "center",
          paddingLeft: 22,
          paddingRight: 10,
        }}
      >
        <Press onPress={onLeft} style={{ flex: 1 }}>
          {leftCaret ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <T s={14} lh={18} c="sub">
                {sub}
              </T>
              <Icon name="chevron-up" size={12} c="sub" />
            </View>
          ) : null}
          <T s={leftCaret ? 17 : 16} lh={22} w={700}>
            {title}
          </T>
          {!leftCaret ? (
            <T s={14} lh={18} c="sub">
              {sub}
            </T>
          ) : null}
        </Press>
        <Btn label={label} onPress={onPress} h={50} style={{ paddingHorizontal: 26 }} />
      </Glass>
    </View>
  );
}

export function StepBars({ n, of = 5 }: { n: number; of?: number }) {
  const { c } = useTheme();
  return (
    <View
      style={{ flex: 1, flexDirection: "row", gap: 5 }}
      accessibilityLabel={`Step ${n} of ${of}`}
    >
      {Array.from({ length: of }, (_, i) => (
        <View
          key={i}
          style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < n ? c.red : c.fill2 }}
        />
      ))}
    </View>
  );
}

export function Field({ style, ...rest }: TextInputProps & { style?: StyleProp<TextStyle> }) {
  const { c } = useTheme();
  return (
    <TextInput
      placeholderTextColor={c.sub}
      allowFontScaling={false}
      style={[
        {
          height: 56,
          borderWidth: 1,
          borderColor: c.line2,
          borderRadius: 16,
          paddingHorizontal: 16,
          fontFamily: family(600),
          fontSize: 17,
          color: c.ink,
          backgroundColor: c.surface,
        },
        style,
      ]}
      {...rest}
    />
  );
}

export function QR({ value, size = 80 }: { value: string; size?: number }) {
  return (
    <View
      style={{
        padding: 8,
        backgroundColor: "#FFFFFF",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "rgba(17,19,24,0.08)",
      }}
    >
      <QRCode value={value} size={size} color="#111318" backgroundColor="#FFFFFF" />
    </View>
  );
}

export function Logo({
  width = 183,
  color = "#FFFFFF",
  seam,
}: {
  width?: number;
  color?: string;
  seam?: string;
}) {
  const { c } = useTheme();
  const h = (width * 1351) / 7981;
  return (
    <Svg width={width} height={h} viewBox="0 -1317 7981 1351" accessibilityLabel="Yoorker">
      <Path d={LOGO_D} fill={color} />
      <Circle cx={3169.5} cy={-488.4} r={522.7} fill={color} />
      {LOGO_SEAMS.map(([d, cap], i) => (
        <Path key={i} d={d} stroke={seam ?? c.red} strokeWidth={39.2} strokeLinecap={cap} />
      ))}
    </Svg>
  );
}

export function IconTile({
  name,
  size = 52,
  c: color,
  bg,
  r = 12,
}: {
  name: IconName;
  size?: number;
  c?: string;
  bg?: string;
  r?: number;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: r,
        backgroundColor: bg ?? t.c.fill,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name={name} size={size * 0.42} c={color ?? t.c.ink} />
    </View>
  );
}

export function VenueLine({
  id,
  when,
  place,
  img,
  right,
  onPress,
}: {
  id?: string;
  when: string;
  place: string;
  img: number;
  right?: ReactNode;
  onPress?: () => void;
}) {
  return (
    <Inset onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Photo source={img} radius={10} style={{ width: 60, height: 60 }} />
      <View style={{ flex: 1 }}>
        <T s={16} lh={22} w={700}>
          {when}
        </T>
        <T s={15} lh={20} c="sub">
          {id}
        </T>
        <T s={15} lh={20} c="sub">
          {place}
        </T>
      </View>
      {right}
    </Inset>
  );
}

export { useTheme };
