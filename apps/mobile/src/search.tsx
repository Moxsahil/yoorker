import { useIsFocused } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { Icon } from "./icons";
import { face, radius, type, useTheme } from "./theme";
import { Txt, back, go } from "./ui";

const HINTS = ["football", "Sector 29", "padel", "Kickback Turf", "box cricket", "badminton"];

function Rotator({ size = 15 }: { size?: number }) {
  const t = useTheme();
  const still = useReducedMotion();
  const focused = useIsFocused();
  const [i, setI] = useState(0);
  const y = useSharedValue(0);
  const o = useSharedValue(1);
  useEffect(() => {
    if (still || !focused) return;
    let swap: ReturnType<typeof setTimeout> | undefined;
    const tick = setInterval(() => {
      y.set(withTiming(-9, { duration: 160 }));
      o.set(withTiming(0, { duration: 160 }));
      swap = setTimeout(() => {
        setI((n) => (n + 1) % HINTS.length);
        y.set(withSequence(withTiming(9, { duration: 0 }), withTiming(0, { duration: 260 })));
        o.set(withTiming(1, { duration: 260 }));
      }, 170);
    }, 2600);
    return () => {
      clearInterval(tick);
      if (swap) clearTimeout(swap);
    };
  }, [still, focused, y, o]);
  const style = useAnimatedStyle(() => ({
    opacity: o.get(),
    transform: [{ translateY: y.get() }],
  }));
  const line = Math.round(size * 1.35);
  return (
    <View
      pointerEvents="none"
      style={{ flexDirection: "row", alignItems: "center", height: line, overflow: "hidden" }}
    >
      <Text style={{ fontFamily: face(400), fontSize: size, lineHeight: line, color: t.c.ink2 }}>
        Search for{" "}
      </Text>
      <Animated.Text
        numberOfLines={1}
        style={[
          {
            flexShrink: 1,
            fontFamily: face(600),
            fontSize: size,
            lineHeight: line,
            color: t.c.ink,
          },
          style,
        ]}
      >
        “{HINTS[i]}”
      </Animated.Text>
    </View>
  );
}

function FilterButton({ count }: { count?: number }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count ? `Filters, ${count} on` : "Filters"}
      onPress={() => go("filters")}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: radius.full,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: pressed ? t.c.fill : "transparent",
      })}
    >
      <Icon name="sliders" size={20} color={t.c.ink} />
      {!!count && (
        <View
          style={{
            position: "absolute",
            top: 3,
            right: 2,
            minWidth: 17,
            height: 17,
            paddingHorizontal: 4,
            borderRadius: radius.full,
            backgroundColor: t.c.brand,
            borderWidth: 2,
            borderColor: t.c.card,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontFamily: face(700), fontSize: 9, color: t.c.onBrand }}>{count}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function SearchBar({
  query,
  meta,
  filters,
}: {
  query?: string;
  meta?: string;
  filters?: number;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        height: 56,
        borderRadius: radius.full,
        backgroundColor: t.c.card,
        borderWidth: 1,
        borderColor: t.c.line,
        boxShadow: t.shadow1,
        flexDirection: "row",
        alignItems: "center",
        paddingRight: 8,
      }}
    >
      <Pressable
        accessibilityRole="search"
        accessibilityLabel={query ? `Search, ${query}` : "Search venues, sports and areas"}
        onPress={() => go("search")}
        style={{
          flex: 1,
          alignSelf: "stretch",
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          paddingLeft: 18,
        }}
      >
        <Icon name="search" size={20} color={t.c.ink} />
        {query ? (
          <View style={{ flex: 1 }}>
            <Txt v="label" lines={1}>
              {query}
            </Txt>
            {meta && (
              <Txt v="caption" c="ink2" lines={1} style={{ lineHeight: 16 }}>
                {meta}
              </Txt>
            )}
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <Rotator />
          </View>
        )}
      </Pressable>
      <View style={{ width: 1, height: 24, backgroundColor: t.c.line, marginHorizontal: 6 }} />
      <FilterButton count={filters} />
    </View>
  );
}

export function SearchField({
  value,
  onChange,
  onSubmit,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: () => void;
}) {
  const t = useTheme();
  const [focus, setFocus] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <View
      style={{
        height: 52,
        borderRadius: radius.full,
        backgroundColor: focus ? t.c.card : t.c.fill,
        borderWidth: 1.5,
        borderColor: focus ? t.c.brand : "transparent",
        flexDirection: "row",
        alignItems: "center",
        paddingLeft: 4,
        paddingRight: 8,
        gap: 4,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={back}
        hitSlop={4}
        style={({ pressed }) => ({
          width: 40,
          height: 40,
          borderRadius: radius.full,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: pressed ? t.c.fill : "transparent",
        })}
      >
        <Icon name="caret-left" size={22} color={t.c.ink} />
      </Pressable>
      <View style={{ flex: 1, justifyContent: "center" }}>
        {!value && (
          <View
            style={[StyleSheet.absoluteFill, { justifyContent: "center", pointerEvents: "none" }]}
          >
            <Rotator size={16} />
          </View>
        )}
        <TextInput
          ref={input}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onSubmitEditing={onSubmit}
          autoFocus
          autoCorrect={false}
          accessibilityLabel="Search venues, sports and areas"
          selectionColor={t.c.brand}
          returnKeyType="search"
          style={[type.body, { fontSize: 16, color: t.c.ink, paddingVertical: 0, height: 48 }]}
        />
      </View>
      {value.length > 0 && (
        <Pressable
          onPress={() => {
            onChange("");
            input.current?.focus();
          }}
          accessibilityLabel="Clear search"
          hitSlop={10}
        >
          <Icon name="x-circle" size={20} color={t.c.ink3} fill />
        </Pressable>
      )}
    </View>
  );
}

export function Marked({ text, q, sub }: { text: string; q: string; sub?: boolean }) {
  const t = useTheme();
  const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  const base = sub
    ? { fontFamily: face(400), fontSize: 13, lineHeight: 18, color: t.c.ink2 }
    : { fontFamily: face(500), fontSize: 16, lineHeight: 22, color: t.c.ink };
  if (at < 0) {
    return (
      <Text numberOfLines={1} style={base}>
        {text}
      </Text>
    );
  }
  return (
    <Text numberOfLines={1} style={base}>
      {text.slice(0, at)}
      <Text style={{ fontFamily: face(700), color: t.c.brand }}>
        {text.slice(at, at + q.length)}
      </Text>
      {text.slice(at + q.length)}
    </Text>
  );
}
