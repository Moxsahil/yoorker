import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

import { Icon, type IconName } from "./icons";
import { face, radius, type, useTheme } from "./theme";
import { ScrollView, Txt, back } from "./ui";

export function Sheet({
  title,
  children,
  footer,
  onClose = back,
}: {
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose?: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, justifyContent: "flex-end" }}>
      <Pressable
        accessibilityLabel="Close"
        onPress={onClose}
        style={[StyleSheet.absoluteFill, { backgroundColor: t.c.scrim }]}
      />
      <View
        style={{
          maxHeight: "88%",
          backgroundColor: t.c.canvas,
          borderTopLeftRadius: radius.xl,
          borderTopRightRadius: radius.xl,
          boxShadow: "0px -8px 32px rgba(16, 24, 18, 0.16)",
          paddingBottom: footer ? 0 : Math.max(insets.bottom, 16),
        }}
      >
        <View
          style={{
            width: 36,
            height: 5,
            borderRadius: 3,
            backgroundColor: t.c.lineStrong,
            alignSelf: "center",
            marginTop: 8,
          }}
        />
        {title && (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingLeft: 20,
              paddingRight: 16,
              paddingTop: 10,
              paddingBottom: 6,
            }}
          >
            <Txt v="title3" style={{ fontFamily: face(700) }}>
              {title}
            </Txt>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              hitSlop={6}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: t.c.fill,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="x" size={18} color={t.c.ink} />
            </Pressable>
          </View>
        )}
        <ScrollView bounces={false} contentContainerStyle={{ paddingBottom: 8 }}>
          {children}
        </ScrollView>
        {footer && (
          <View
            style={{
              paddingTop: 12,
              paddingHorizontal: 20,
              paddingBottom: Math.max(insets.bottom, 12) + 8,
              borderTopWidth: 1,
              borderTopColor: t.c.line,
              gap: 10,
            }}
          >
            {footer}
          </View>
        )}
      </View>
    </View>
  );
}

export function Stars({
  value,
  size = 16,
  onChange,
}: {
  value: number;
  size?: number;
  onChange?: (n: number) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", gap: size > 24 ? 10 : 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          disabled={!onChange}
          onPress={() => onChange?.(n)}
          accessibilityRole={onChange ? "button" : undefined}
          accessibilityLabel={onChange ? `${n} star${n > 1 ? "s" : ""}` : undefined}
          hitSlop={onChange ? 4 : 0}
        >
          <Icon
            name="star"
            size={size}
            fill={n <= Math.round(value)}
            color={n <= Math.round(value) ? t.c.star : t.c.ink3}
          />
        </Pressable>
      ))}
    </View>
  );
}

export function StateIcon({
  icon,
  tone = "brand",
  size = 72,
}: {
  icon: IconName;
  tone?: "brand" | "danger" | "warning" | "info" | "neutral";
  size?: number;
}) {
  const t = useTheme();
  const [bg, fg] =
    tone === "danger"
      ? [t.c.dangerSoft, t.c.danger]
      : tone === "warning"
        ? [t.c.warningSoft, t.c.warning]
        : tone === "info"
          ? [t.c.infoSoft, t.c.info]
          : tone === "neutral"
            ? [t.c.fill, t.c.ink]
            : [t.c.brandSoft, t.c.brand];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name={icon} size={size * 0.5} color={fg} fill={tone !== "neutral"} />
    </View>
  );
}

export type Step = { title: string; sub?: string; state: "done" | "now" | "next" };

export function Timeline({ steps }: { steps: Step[] }) {
  const t = useTheme();
  return (
    <View>
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        const dot = s.state === "done" ? t.c.brand : s.state === "now" ? t.c.warning : t.c.line;
        return (
          <View key={s.title} style={{ flexDirection: "row", gap: 14 }}>
            <View style={{ alignItems: "center", width: 22 }}>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: s.state === "next" ? t.c.card : dot,
                  borderWidth: s.state === "next" ? 2 : 0,
                  borderColor: t.c.line,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {s.state === "done" && (
                  <Icon name="check" size={13} color={t.c.onBrand} weight="bold" />
                )}
                {s.state === "now" && (
                  <View
                    style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#ffffff" }}
                  />
                )}
              </View>
              {!last && (
                <View
                  style={{
                    width: 2,
                    flex: 1,
                    minHeight: 22,
                    marginVertical: 3,
                    backgroundColor: s.state === "done" ? t.c.brand : t.c.line,
                  }}
                />
              )}
            </View>
            <View style={{ flex: 1, paddingBottom: last ? 0 : 16 }}>
              <Txt v="label" c={s.state === "next" ? "ink2" : "ink"}>
                {s.title}
              </Txt>
              {s.sub && (
                <Txt v="caption" c="ink2">
                  {s.sub}
                </Txt>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function SectionHead({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "baseline",
        justifyContent: "space-between",
        marginBottom: 12,
      }}
    >
      <Txt v="title3" style={{ fontFamily: face(700) }}>
        {title}
      </Txt>
      {action && (
        <Pressable onPress={onAction} hitSlop={8}>
          <Txt v="label" c="brand">
            {action}
          </Txt>
        </Pressable>
      )}
    </View>
  );
}

export function GateCode({ code, sub }: { code: string; sub: string }) {
  const t = useTheme();
  return (
    <View
      style={{
        borderRadius: radius.lg,
        backgroundColor: t.c.pitch,
        padding: 18,
        overflow: "hidden",
      }}
    >
      <Text style={[type.caption, { color: t.c.onPitch, fontFamily: face(600) }]}>
        Tonight&apos;s gate code still works
      </Text>
      <Text
        style={{
          fontFamily: face(800),
          fontSize: 44,
          lineHeight: 50,
          letterSpacing: 6,
          color: t.c.onPitch,
          fontVariant: ["tabular-nums"],
          marginTop: 4,
        }}
      >
        {code}
      </Text>
      <Text style={[type.callout, { color: t.c.onPitch, fontFamily: face(500) }]}>{sub}</Text>
      <View style={{ position: "absolute", right: -18, top: -18, opacity: 0.16 }}>
        <Icon name="qr" size={120} color={t.c.onPitch} />
      </View>
    </View>
  );
}

export function EmptyArt({ width = 180 }: { width?: number }) {
  const t = useTheme();
  const h = (width * 132) / 180;
  return (
    <Svg width={width} height={h} viewBox="0 0 180 132">
      <Path d="M44 34 L170 34 L150 118 L24 118 Z" fill={t.c.pitch} />
      <Path d="M77 34 L105 34 L85 118 L57 118 Z" fill="rgba(0,0,0,0.12)" />
      <Path d="M133 34 L161 34 L141 118 L113 118 Z" fill="rgba(0,0,0,0.12)" />
      <Path
        d="M52 42 L160 42 L143 110 L35 110 Z"
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.85}
        strokeWidth={2.5}
      />
      <Line
        x1={106}
        y1={42}
        x2={89}
        y2={110}
        stroke="#ffffff"
        strokeOpacity={0.85}
        strokeWidth={2.5}
      />
      <Circle
        cx={97}
        cy={76}
        r={13}
        fill="none"
        stroke="#ffffff"
        strokeOpacity={0.85}
        strokeWidth={2.5}
      />
      <Circle cx={140} cy={104} r={15} fill={t.c.volt} />
      <Path
        d="M127 98c8 5 18 5 26 0M127 110c8-5 18-5 26 0"
        fill="none"
        stroke={t.c.onVolt}
        strokeOpacity={0.5}
        strokeWidth={2}
      />
      <Rect
        x={20}
        y={6}
        width={46}
        height={50}
        rx={8}
        fill={t.c.card}
        transform="rotate(-8 43 31)"
      />
      <Rect
        x={20}
        y={6}
        width={46}
        height={13}
        rx={6}
        fill={t.c.danger}
        transform="rotate(-8 43 31)"
      />
      <Rect
        x={30}
        y={27}
        width={26}
        height={6}
        rx={3}
        fill={t.c.fill}
        transform="rotate(-8 43 31)"
      />
      <Rect
        x={30}
        y={38}
        width={18}
        height={6}
        rx={3}
        fill={t.c.fill}
        transform="rotate(-8 43 31)"
      />
    </Svg>
  );
}

export function KeyValue({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
      <Txt c="ink2" style={{ flex: 1 }}>
        {k}
      </Txt>
      <Txt
        num
        style={{
          fontFamily: face(strong ? 700 : 500),
          flexShrink: 0,
          maxWidth: "60%",
          textAlign: "right",
        }}
      >
        {v}
      </Txt>
    </View>
  );
}
