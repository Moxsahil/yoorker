import { BlurView } from "expo-blur";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { Image } from "expo-image";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  useEffect,
  useRef,
  type ComponentPropsWithRef,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  Platform,
  Pressable,
  ScrollView as RNScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageStyle,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SafeAreaView as NativeSafeArea } from "react-native-screens/experimental";

import { MAP } from "@/data/images";

import type { IconWeight } from "phosphor-react-native";

import { Icon, type IconName } from "./icons";
import { face, radius, size, type, useTheme, type Palette, type TypeName } from "./theme";

type ColorKey = keyof Palette;

export function Txt({
  v = "body",
  c = "ink",
  style,
  lines,
  center,
  num,
  strike,
  children,
}: {
  v?: TypeName;
  c?: ColorKey;
  style?: StyleProp<TextStyle>;
  lines?: number;
  center?: boolean;
  num?: boolean;
  strike?: boolean;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <Text
      numberOfLines={lines}
      style={[
        type[v],
        { color: t.c[c] },
        center && { textAlign: "center" },
        num && { fontVariant: ["tabular-nums"] },
        strike && { textDecorationLine: "line-through" },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Screen({
  bg = "canvas",
  lightStatus,
  children,
}: {
  bg?: "canvas" | "surface";
  lightStatus?: boolean;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.c[bg] }}>
      <StatusBar style={lightStatus ? "light" : t.dark ? "light" : "dark"} />
      {children}
    </View>
  );
}

export function ScrollView(props: ComponentPropsWithRef<typeof RNScrollView>) {
  return (
    <RNScrollView
      showsVerticalScrollIndicator={false}
      showsHorizontalScrollIndicator={false}
      {...props}
    />
  );
}

export const NATIVE_TABS = Platform.OS === "ios";

export const LIQUID =
  Platform.OS === "ios" && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();

const TAB_ROUTES = ["home", "explore", "bookings", "profile"];

let tabsMounted = false;

export function useTabsMounted() {
  useEffect(() => {
    tabsMounted = true;
    return () => {
      tabsMounted = false;
    };
  }, []);
}

export const tab = (screen: string, params?: Record<string, string>) => {
  const href = { pathname: `/${screen}`, params };
  if (tabsMounted) router.dismissTo(href);
  else router.push(href);
};

export const go = (screen: string, params?: Record<string, string>) =>
  TAB_ROUTES.includes(screen)
    ? tab(screen, params)
    : router.push({ pathname: "/[screen]", params: { screen, ...params } });

export const tabBarSpace = (bottomInset: number) => bottomInset + size.tabbar;

export function useTabScroll(top: number) {
  const insets = useSafeAreaInsets();
  if (NATIVE_TABS) {
    return {
      contentInsetAdjustmentBehavior: "automatic" as const,
      contentContainerStyle: { paddingTop: top, paddingBottom: 32 },
    };
  }
  return {
    contentContainerStyle: {
      paddingTop: insets.top + top,
      paddingBottom: tabBarSpace(insets.bottom) + 32,
    },
  };
}

export function TabDock({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const base = {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: "box-none",
  } as const;
  if (NATIVE_TABS) {
    return (
      <NativeSafeArea edges={{ bottom: true }} style={[base, { flex: 0 }]}>
        {children}
      </NativeSafeArea>
    );
  }
  return <View style={[base, { paddingBottom: tabBarSpace(insets.bottom) }]}>{children}</View>;
}

export const back = () => (router.canGoBack() ? router.back() : router.replace("/home"));

type BtnKind = "primary" | "secondary" | "tonal" | "ghost" | "danger" | "dangerOutline" | "ink";

export function Btn({
  label,
  onPress,
  kind = "primary",
  size: s = "lg",
  icon,
  block,
  disabled,
  style,
}: {
  label: string;
  onPress?: () => void;
  kind?: BtnKind;
  size?: "lg" | "md" | "sm";
  icon?: IconName;
  block?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const h = s === "lg" ? size.controlLg : s === "md" ? size.controlMd : size.controlSm;
  const fg = disabled
    ? t.c.ink2
    : kind === "primary"
      ? t.c.onBrand
      : kind === "ink"
        ? t.c.canvas
        : kind === "ghost"
          ? t.c.brand
          : kind === "danger" || kind === "dangerOutline"
            ? t.c.danger
            : t.c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          height: h,
          paddingHorizontal: kind === "ghost" ? 8 : s === "lg" ? 24 : s === "md" ? 18 : 14,
          borderRadius: radius.full,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          alignSelf: block ? "stretch" : "flex-start",
        },
        disabled
          ? { backgroundColor: t.c.fill }
          : kind === "primary"
            ? { backgroundColor: pressed ? t.c.brandPressed : t.c.brand }
            : kind === "ink"
              ? { backgroundColor: t.c.ink, opacity: pressed ? 0.85 : 1 }
              : kind === "secondary" || kind === "dangerOutline"
                ? {
                    backgroundColor: pressed ? t.c.fill : t.c.card,
                    borderWidth: 1,
                    borderColor: kind === "dangerOutline" ? t.c.danger : t.c.lineStrong,
                  }
                : kind === "tonal"
                  ? { backgroundColor: t.c.fill, opacity: pressed ? 0.7 : 1 }
                  : { opacity: pressed ? 0.6 : 1 },
        style,
      ]}
    >
      {icon && <Icon name={icon} size={s === "sm" ? 16 : 20} color={fg} />}
      <Text
        style={{
          fontFamily: face(600),
          fontSize: s === "lg" ? 16 : s === "md" ? 15 : 14,
          lineHeight: 20,
          letterSpacing: -0.1,
          color: fg,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function IconBtn({
  name,
  label,
  onPress,
  kind = Platform.OS === "ios" ? "glass" : "card",
  small,
  fill,
  color,
  dot,
  weight,
}: {
  name: IconName;
  label: string;
  onPress?: () => void;
  kind?: "card" | "tonal" | "plain" | "glass" | "float";
  small?: boolean;
  fill?: boolean;
  color?: string;
  dot?: string;
  weight?: IconWeight;
}) {
  const t = useTheme();
  const look = kind === "float" ? (LIQUID ? "glass" : "card") : kind;
  const d = small ? 36 : look === "glass" && Platform.OS === "ios" ? 44 : 40;
  const content = (
    <>
      <View style={{ zIndex: 1 }}>
        <Icon
          name={name}
          size={small ? 18 : 20}
          fill={fill}
          weight={weight}
          color={color ?? (look === "glass" ? t.c.onGlass : t.c.ink)}
        />
      </View>
      {dot && (
        <View
          style={{
            position: "absolute",
            top: 8,
            right: 9,
            width: 9,
            height: 9,
            borderRadius: 5,
            backgroundColor: dot,
            borderWidth: 2,
            borderColor: t.c.card,
          }}
        />
      )}
    </>
  );
  if (look === "glass" && LIQUID) {
    return (
      <GlassView
        isInteractive
        colorScheme={t.dark ? "dark" : "light"}
        style={{ width: d, height: d, borderRadius: d / 2 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={onPress}
          hitSlop={(44 - d) / 2 + 2}
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          {content}
        </Pressable>
      </GlassView>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={(44 - d) / 2 + 2}
      style={({ pressed }) => ({
        width: d,
        height: d,
        borderRadius: d / 2,
        alignItems: "center",
        justifyContent: "center",
        overflow: look === "glass" ? "hidden" : "visible",
        opacity: pressed ? 0.7 : 1,
        backgroundColor: look === "card" ? t.c.card : look === "tonal" ? t.c.fill : "transparent",
        borderWidth: look === "card" ? 1 : 0,
        borderColor: t.c.line,
      })}
    >
      {look === "glass" && <Glass />}
      {content}
    </Pressable>
  );
}

export function BackBtn({ onPress = back }: { onPress?: () => void }) {
  return (
    <IconBtn
      name="caret-left"
      label="Back"
      onPress={onPress}
      weight={Platform.OS === "ios" ? "bold" : undefined}
    />
  );
}

export function IconGroup({
  items,
  kind = "glass",
}: {
  items: { name: IconName; label: string; onPress?: () => void; fill?: boolean; color?: string }[];
  kind?: "glass" | "card";
}) {
  const t = useTheme();
  const glass = kind === "glass";
  const buttons = items.map((it) => (
    <Pressable
      key={it.label}
      accessibilityRole="button"
      accessibilityLabel={it.label}
      onPress={it.onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed && !(glass && LIQUID) ? 0.6 : 1,
      })}
    >
      <Icon
        name={it.name}
        size={20}
        fill={it.fill}
        color={it.color ?? (glass ? t.c.onGlass : t.c.ink)}
      />
    </Pressable>
  ));
  const shape = { height: 40, borderRadius: radius.full, paddingHorizontal: 2 } as const;
  if (glass && LIQUID) {
    return (
      <GlassView
        isInteractive
        colorScheme={t.dark ? "dark" : "light"}
        style={[shape, { flexDirection: "row" }]}
      >
        {buttons}
      </GlassView>
    );
  }
  return (
    <View
      style={[
        shape,
        glass
          ? { overflow: "hidden" }
          : { backgroundColor: t.c.card, borderWidth: 1, borderColor: t.c.line },
      ]}
    >
      {glass && <Glass />}
      <View style={{ zIndex: 1, flex: 1, flexDirection: "row" }}>{buttons}</View>
    </View>
  );
}

export function Glass({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      {Platform.OS === "ios" && (
        <BlurView
          intensity={60}
          tint={t.dark ? "systemChromeMaterialDark" : "systemChromeMaterialLight"}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: Platform.OS === "ios" ? t.c.glass : t.c.card },
        ]}
      />
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
  img,
  float,
  caret,
  count,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  img?: number;
  float?: boolean;
  caret?: boolean;
  count?: number;
}) {
  const t = useTheme();
  const fg = selected ? t.c.canvas : t.c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        height: size.chip,
        paddingLeft: img ? 8 : 14,
        paddingRight: 14,
        borderRadius: radius.full,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: selected ? t.c.ink : t.c.card,
        borderWidth: selected ? 0 : 1,
        borderColor: t.c.line,
        boxShadow: float && !selected ? t.shadow1 : undefined,
      }}
    >
      {img && <Image source={img} style={{ width: 24, height: 24 }} contentFit="contain" />}
      {icon && <Icon name={icon} size={16} color={fg} />}
      <Text style={[type.callout, { color: fg }]}>{label}</Text>
      {count ? (
        <View
          style={{
            minWidth: 18,
            height: 18,
            paddingHorizontal: 5,
            borderRadius: 9,
            backgroundColor: t.c.brand,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontFamily: face(700), fontSize: 11, color: t.c.onBrand }}>{count}</Text>
        </View>
      ) : null}
      {caret && <Icon name="caret-down" size={14} color={fg} />}
    </Pressable>
  );
}

export function HScroll({
  children,
  gap = 8,
  style,
}: {
  children: ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <ScrollView
      horizontal
      style={[{ flexGrow: 0 }, style]}
      contentContainerStyle={{ paddingHorizontal: 20, gap }}
    >
      {children}
    </ScrollView>
  );
}

export function Seg<K extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly (readonly [K, string])[];
  value: K;
  onChange: (k: K) => void;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        padding: 3,
        gap: 2,
        borderRadius: radius.full,
        backgroundColor: t.c.fill,
      }}
    >
      {items.map(([k, label]) => {
        const on = k === value;
        return (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(k)}
            style={{
              flex: 1,
              height: 34,
              borderRadius: radius.full,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: on ? t.c.raised : "transparent",
              boxShadow: on ? "0px 1px 3px rgba(16, 24, 18, 0.12)" : undefined,
            }}
          >
            <Text style={[type.label, { fontSize: 14, color: on ? t.c.ink : t.c.ink2 }]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Tabs<K extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly (readonly [K, string])[];
  value: K;
  onChange: (k: K) => void;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 24,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: t.c.line,
        backgroundColor: t.c.canvas,
      }}
    >
      {items.map(([k, label]) => {
        const on = k === value;
        return (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(k)}
            style={{ paddingTop: 12, paddingBottom: 11 }}
          >
            <Text style={[type.label, { color: on ? t.c.ink : t.c.ink2 }]}>{label}</Text>
            {on && (
              <View
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: -1,
                  height: 2,
                  borderRadius: 1,
                  backgroundColor: t.c.ink,
                }}
              />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: ReactNode;
  hint?: string;
  error?: boolean;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[type.callout, { color: t.c.ink }]}>{label}</Text>
      {children}
      {hint && (
        <Txt v="caption" c={error ? "danger" : "ink2"}>
          {hint}
        </Txt>
      )}
    </View>
  );
}

export function Input({
  value,
  onChangeText,
  placeholder,
  prefix,
  keyboardType,
  autoFocus,
  maxLength,
}: {
  value: string;
  onChangeText: (s: string) => void;
  placeholder?: string;
  prefix?: string;
  keyboardType?: "default" | "phone-pad" | "email-address" | "number-pad";
  autoFocus?: boolean;
  maxLength?: number;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        height: size.controlLg,
        borderRadius: radius.md,
        backgroundColor: t.c.card,
        borderWidth: 1,
        borderColor: t.c.lineStrong,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        gap: 12,
      }}
    >
      {prefix && (
        <View
          style={{ paddingRight: 12, borderRightWidth: 1, borderRightColor: t.c.line, height: 24 }}
        >
          <Text style={[type.bodyLg, { fontFamily: face(500), color: t.c.ink }]}>{prefix}</Text>
        </View>
      )}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={t.c.ink2}
        keyboardType={keyboardType}
        autoFocus={autoFocus}
        maxLength={maxLength}
        selectionColor={t.c.brand}
        style={[type.bodyLg, { flex: 1, color: t.c.ink, fontVariant: ["tabular-nums"] }]}
      />
    </View>
  );
}

export function Otp({ value, onChange }: { value: string; onChange: (s: string) => void }) {
  const t = useTheme();
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <Pressable onPress={() => ref.current?.focus()} accessibilityLabel="Enter the code">
      <View style={{ flexDirection: "row", gap: 8 }}>
        {Array.from({ length: 6 }, (_, i) => {
          const active = i === value.length;
          return (
            <View
              key={i}
              style={{
                width: 48,
                height: 58,
                borderRadius: radius.md,
                backgroundColor: t.c.card,
                borderWidth: active ? 2 : 1,
                borderColor: active ? t.c.brand : t.c.lineStrong,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {value[i] ? (
                <Text
                  style={{
                    fontFamily: face(600),
                    fontSize: 24,
                    color: t.c.ink,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {value[i]}
                </Text>
              ) : active ? (
                <View
                  style={{ width: 2, height: 26, borderRadius: 1, backgroundColor: t.c.brand }}
                />
              ) : null}
            </View>
          );
        })}
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(s) => onChange(s.replace(/\D/g, "").slice(0, 6))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoFocus
        maxLength={6}
        caretHidden
        style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
      />
    </Pressable>
  );
}

export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: () => void;
  label: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={onChange}
      style={{
        width: 51,
        height: 31,
        borderRadius: 16,
        backgroundColor: on ? t.c.brand : t.c.lineStrong,
        padding: 2,
        alignItems: on ? "flex-end" : "flex-start",
      }}
    >
      <View
        style={{
          width: 27,
          height: 27,
          borderRadius: 14,
          backgroundColor: "#ffffff",
          boxShadow: "0px 2px 4px rgba(0, 0, 0, 0.2)",
        }}
      />
    </Pressable>
  );
}

export function Radio({ on }: { on: boolean }) {
  const t = useTheme();
  return (
    <View
      style={{
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: on ? 7 : 1.5,
        borderColor: on ? t.c.brand : t.c.lineStrong,
      }}
    />
  );
}

export function Badge({
  label,
  tone = "neutral",
  icon,
}: {
  label: string;
  tone?: "success" | "warning" | "danger" | "info" | "neutral" | "volt";
  icon?: IconName;
}) {
  const t = useTheme();
  const [bg, fg] =
    tone === "success"
      ? [t.c.brandSoft, t.c.brand]
      : tone === "warning"
        ? [t.c.warningSoft, t.c.warning]
        : tone === "danger"
          ? [t.c.dangerSoft, t.c.danger]
          : tone === "info"
            ? [t.c.infoSoft, t.c.info]
            : tone === "volt"
              ? [t.c.volt, t.c.onVolt]
              : [t.c.fill, t.c.ink2];
  return (
    <View
      style={{
        height: 24,
        paddingHorizontal: 8,
        borderRadius: radius.xs,
        backgroundColor: bg,
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
      }}
    >
      {icon && <Icon name={icon} size={14} color={fg} fill={icon === "lightning"} />}
      <Text style={{ fontFamily: face(600), fontSize: 12, lineHeight: 16, color: fg }}>
        {label}
      </Text>
    </View>
  );
}

export function PhotoBadge({ label, icon }: { label: string; icon?: IconName }) {
  const t = useTheme();
  return (
    <View
      style={{
        height: 28,
        paddingHorizontal: 10,
        borderRadius: radius.full,
        overflow: "hidden",
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        alignSelf: "flex-start",
      }}
    >
      <Glass />
      <View style={{ zIndex: 1, flexDirection: "row", alignItems: "center", gap: 4 }}>
        {icon && <Icon name={icon} size={14} color={t.c.onGlass} />}
        <Text style={{ fontFamily: face(600), fontSize: 13, color: t.c.onGlass }}>{label}</Text>
      </View>
    </View>
  );
}

export function Avatar({
  initials,
  tone = 0,
  size: d = 32,
  ring,
}: {
  initials: string;
  tone?: number;
  size?: number;
  ring?: string;
}) {
  const t = useTheme();
  const tones = [
    [t.c.brandSoft, t.c.brand],
    [t.c.infoSoft, t.c.info],
    [t.c.warningSoft, t.c.warning],
    [t.c.dangerSoft, t.c.danger],
    [t.c.fill, t.c.ink2],
  ];
  const [bg, fg] = tones[tone % tones.length];
  return (
    <View
      style={{
        width: d,
        height: d,
        borderRadius: d / 2,
        backgroundColor: bg,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: ring ? 2 : 0,
        borderColor: ring,
      }}
    >
      <Text style={{ fontFamily: face(700), fontSize: d >= 64 ? 24 : d < 30 ? 10 : 12, color: fg }}>
        {initials}
      </Text>
    </View>
  );
}

export function Avatars({
  people,
  size: d = 32,
  ring,
}: {
  people: { initials: string; tone: number }[];
  size?: number;
  ring: string;
}) {
  return (
    <View style={{ flexDirection: "row" }}>
      {people.map((p, i) => (
        <View key={p.initials} style={{ marginLeft: i === 0 ? 0 : d < 30 ? -4 : -6 }}>
          <Avatar initials={p.initials} tone={p.tone} size={d} ring={ring} />
        </View>
      ))}
    </View>
  );
}

export function Group({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: t.c.card,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: t.c.line,
          overflow: "hidden",
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function GroupLabel({ children }: { children: string }) {
  return (
    <Txt
      v="caption"
      c="ink2"
      style={{ fontFamily: face(600), paddingHorizontal: 4, marginBottom: 8 }}
    >
      {children}
    </Txt>
  );
}

export function Row({
  icon,
  lead,
  title,
  sub,
  value,
  chevron,
  right,
  first,
  inset = true,
  onPress,
}: {
  icon?: IconName;
  lead?: ReactNode;
  title: string;
  sub?: string;
  value?: string;
  chevron?: boolean;
  right?: ReactNode;
  first?: boolean;
  inset?: boolean;
  onPress?: () => void;
}) {
  const t = useTheme();
  const box: ViewStyle = {
    minHeight: sub ? 68 : size.row,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  };
  const body = (
    <>
      {!first && (
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            left: icon && inset ? 52 : 16,
            height: 1,
            backgroundColor: t.c.line,
          }}
        />
      )}
      {icon && <Icon name={icon} size={22} color={t.c.ink} />}
      {lead}
      <View style={{ flex: 1 }}>
        <Text
          style={[
            type.bodyLg,
            { fontSize: 16, lineHeight: 22, fontFamily: face(500), color: t.c.ink },
          ]}
        >
          {title}
        </Text>
        {sub && (
          <Txt v="caption" c="ink2">
            {sub}
          </Txt>
        )}
      </View>
      {value && (
        <Txt c="ink2" num>
          {value}
        </Txt>
      )}
      {right}
      {chevron && <Icon name="caret-right" size={18} color={t.c.ink2} />}
    </>
  );
  if (!onPress) return <View style={box}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [box, pressed && { backgroundColor: t.c.fill }]}
    >
      {body}
    </Pressable>
  );
}

export function Banner({
  tone = "info",
  title,
  text,
}: {
  tone?: "info" | "success" | "warning" | "danger";
  title?: string;
  text: string;
}) {
  const t = useTheme();
  const [bg, fg, icon] =
    tone === "success"
      ? [t.c.brandSoft, t.c.brand, "check-circle" as const]
      : tone === "warning"
        ? [t.c.warningSoft, t.c.warning, "clock" as const]
        : tone === "danger"
          ? [t.c.dangerSoft, t.c.danger, "warning" as const]
          : [t.c.infoSoft, t.c.info, "info" as const];
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 12,
        padding: 14,
        paddingHorizontal: 16,
        borderRadius: radius.md,
        backgroundColor: bg,
      }}
    >
      <Icon name={icon} size={20} color={fg} fill={icon !== "clock"} />
      <View style={{ flex: 1 }}>
        {title && (
          <Txt v="label" style={{ fontSize: 14 }}>
            {title}
          </Txt>
        )}
        <Txt v="callout" style={{ fontFamily: face(400) }}>
          {text}
        </Txt>
      </View>
    </View>
  );
}

export function Progress({ value, height = 6 }: { value: number; height?: number }) {
  const t = useTheme();
  return (
    <View
      style={{ height, borderRadius: height / 2, backgroundColor: t.c.fill, overflow: "hidden" }}
    >
      <View
        style={{
          width: `${Math.round(value * 100)}%`,
          height: "100%",
          borderRadius: height / 2,
          backgroundColor: t.c.brand,
        }}
      />
    </View>
  );
}

export function NavBar({
  title,
  sub,
  right,
  left,
  solid,
}: {
  title?: string;
  sub?: string;
  right?: ReactNode;
  left?: ReactNode;
  solid?: boolean;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        height: 52,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: solid ? t.c.canvas : "transparent",
      }}
    >
      {left ?? <BackBtn />}
      {title && (
        <View
          pointerEvents="none"
          style={{ position: "absolute", left: 104, right: 104, alignItems: "center" }}
        >
          <Txt v="label" style={{ fontSize: 17, lineHeight: 22 }} lines={1}>
            {title}
          </Txt>
          {sub && (
            <Txt v="caption" c="ink2" style={{ fontSize: 12, lineHeight: 16 }} lines={1}>
              {sub}
            </Txt>
          )}
        </View>
      )}
      <View style={{ flexDirection: "row", gap: 8 }}>{right}</View>
    </View>
  );
}

export function BookingBar({
  price,
  unit,
  sub,
  cta,
  onPress,
  icon,
  stacked,
  note,
  noteIcon,
  secondary,
}: {
  price?: string;
  unit?: string;
  sub?: string;
  cta: string;
  onPress?: () => void;
  icon?: IconName;
  stacked?: boolean;
  note?: string;
  noteIcon?: IconName;
  secondary?: { label: string; onPress?: () => void };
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
        flexDirection: stacked ? "column" : "row",
        alignItems: stacked ? "stretch" : "center",
        gap: stacked ? 10 : 16,
      }}
    >
      {price && (
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontFamily: face(700),
              fontSize: 20,
              lineHeight: 26,
              letterSpacing: -0.3,
              color: t.c.ink,
              fontVariant: ["tabular-nums"],
            }}
          >
            {price}
            {unit && (
              <Text style={{ fontFamily: face(500), fontSize: 14, color: t.c.ink2 }}> {unit}</Text>
            )}
          </Text>
          {sub && (
            <Txt v="caption" c="ink2" lines={1}>
              {sub}
            </Txt>
          )}
        </View>
      )}
      <Btn label={cta} onPress={onPress} icon={icon} block={stacked} />
      {secondary && (
        <Btn label={secondary.label} onPress={secondary.onPress} kind="secondary" block />
      )}
      {note && (
        <View
          style={{ flexDirection: "row", gap: 6, justifyContent: "center", alignItems: "center" }}
        >
          {noteIcon && <Icon name={noteIcon} size={14} color={t.c.ink2} />}
          <Txt v="caption" c="ink2" style={{ fontSize: 12, lineHeight: 16 }}>
            {note}
          </Txt>
        </View>
      )}
    </View>
  );
}

export function MapImage({ style }: { style?: StyleProp<ImageStyle> }) {
  const t = useTheme();
  return (
    <Image
      source={t.dark ? MAP.dark : MAP.light}
      style={[StyleSheet.absoluteFill, style]}
      contentFit="cover"
      contentPosition="center"
    />
  );
}

export function PricePin({
  label,
  selected,
  muted,
  onPress,
  style,
}: {
  label: string;
  selected?: boolean;
  muted?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const bg = selected ? t.c.ink : t.c.card;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[{ position: "absolute", alignItems: "center", zIndex: selected ? 6 : 5 }, style]}
    >
      <View
        style={{
          height: selected ? 34 : 30,
          paddingHorizontal: selected ? 12 : 10,
          borderRadius: radius.full,
          backgroundColor: bg,
          alignItems: "center",
          justifyContent: "center",
          boxShadow: t.shadow2,
          borderWidth: selected ? 0 : 1,
          borderColor: t.c.line,
        }}
      >
        <Text
          style={{
            fontFamily: face(700),
            fontSize: selected ? 14 : 13,
            color: selected ? t.c.canvas : muted ? t.c.ink2 : t.c.ink,
            fontVariant: ["tabular-nums"],
          }}
        >
          {label}
        </Text>
      </View>
      <View
        style={{
          width: 10,
          height: 10,
          marginTop: -6,
          borderRadius: 2,
          transform: [{ rotate: "45deg" }],
          backgroundColor: bg,
        }}
      />
    </Pressable>
  );
}

export function MeDot({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          width: 78,
          height: 78,
          marginLeft: -39,
          marginTop: -39,
          borderRadius: 39,
          backgroundColor: "rgba(36, 87, 197, 0.14)",
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <View
        style={{
          width: 18,
          height: 18,
          borderRadius: 9,
          backgroundColor: t.c.info,
          borderWidth: 3,
          borderColor: "#ffffff",
          boxShadow: t.shadow1,
        }}
      />
    </View>
  );
}

export function VenuePin({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          width: 40,
          height: 40,
          marginLeft: -20,
          marginTop: -40,
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          borderBottomRightRadius: 20,
          borderBottomLeftRadius: 4,
          transform: [{ rotate: "-45deg" }],
          backgroundColor: t.c.brand,
          borderWidth: 3,
          borderColor: t.c.canvas,
          alignItems: "center",
          justifyContent: "center",
          boxShadow: t.shadow2,
        },
        style,
      ]}
    >
      <View style={{ transform: [{ rotate: "45deg" }] }}>
        <Icon name="ball" size={18} color={t.c.onBrand} />
      </View>
    </View>
  );
}

export function Steps({ at, of = 3 }: { at: number; of?: number }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, flexDirection: "row", gap: 6, marginHorizontal: 16 }}>
      {Array.from({ length: of }, (_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height: 4,
            borderRadius: 2,
            backgroundColor: i < at ? t.c.brand : t.c.fill,
          }}
        />
      ))}
    </View>
  );
}

export function Ticket({ code, rows }: { code: string; rows: [string, string][] }) {
  const t = useTheme();
  const notch = {
    position: "absolute" as const,
    top: 222 - 13,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: t.c.surface,
  };
  return (
    <View
      style={{
        backgroundColor: t.c.card,
        borderRadius: radius.xl,
        boxShadow: t.dark
          ? undefined
          : "0px 1px 2px rgba(16, 24, 18, 0.06), 0px 10px 24px rgba(16, 24, 18, 0.12)",
        borderWidth: t.dark ? 1 : 0,
        borderColor: t.c.line,
      }}
    >
      <View style={{ height: 222, alignItems: "center", justifyContent: "center", gap: 10 }}>
        <View style={{ padding: 10, borderRadius: radius.md, backgroundColor: "#ffffff" }}>
          <QRCode
            value={`https://yoorker.com/t/${code}`}
            size={136}
            color="#121412"
            backgroundColor="#ffffff"
          />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text
            style={{
              fontFamily: face(700),
              fontSize: 15,
              letterSpacing: 1,
              color: t.c.ink,
              fontVariant: ["tabular-nums"],
            }}
          >
            {code}
          </Text>
          <Icon name="copy" size={16} color={t.c.ink2} />
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 6, marginHorizontal: 22, overflow: "hidden" }}>
        {Array.from({ length: 34 }, (_, i) => (
          <View key={i} style={{ width: 4, height: 2, backgroundColor: t.c.line }} />
        ))}
      </View>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          paddingHorizontal: 22,
          paddingVertical: 18,
          rowGap: 14,
        }}
      >
        {rows.map(([k, v]) => (
          <View key={k} style={{ width: "50%" }}>
            <Txt v="caption" c="ink2" style={{ fontSize: 12, lineHeight: 16 }}>
              {k}
            </Txt>
            <Txt v="label" num>
              {v}
            </Txt>
          </View>
        ))}
      </View>
      <View style={[notch, { left: -13 }]} />
      <View style={[notch, { right: -13 }]} />
    </View>
  );
}
