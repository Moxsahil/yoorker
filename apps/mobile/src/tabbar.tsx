import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useEffect, useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TabIcon, type TabName } from "./tab-icons";
import { face, size, useTheme } from "./theme";

const ITEMS: Record<string, [string, TabName]> = {
  home: ["Home", "home"],
  explore: ["Explore", "explore"],
  bookings: ["Bookings", "bookings"],
  profile: ["Profile", "profile"],
};

const emphasized = Easing.bezier(0.2, 0, 0, 1);

function Item({
  label,
  icon,
  on,
  onPress,
}: {
  label: string;
  icon: TabName;
  on: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const still = useReducedMotion();
  const grow = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    grow.set(still ? (on ? 1 : 0) : withTiming(on ? 1 : 0, { duration: 260, easing: emphasized }));
  }, [on, still, grow]);
  const pill = useAnimatedStyle(() => ({
    opacity: grow.get(),
    transform: [{ scaleX: 0.4 + 0.6 * grow.get() }],
  }));
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 4 }}
    >
      <View style={{ width: 64, height: 32, alignItems: "center", justifyContent: "center" }}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { borderRadius: 16, backgroundColor: t.c.volt }, pill]}
        />
        <View style={{ zIndex: 1 }}>
          <TabIcon name={icon} on={on} color={on ? t.c.onVolt : t.c.ink2} />
        </View>
      </View>
      <Text
        numberOfLines={1}
        style={{
          fontFamily: face(on ? 700 : 500),
          fontSize: 12,
          lineHeight: 16,
          color: on ? t.c.ink : t.c.ink2,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setTyping(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  if (typing) return null;
  const focused = state.routes[state.index]?.key;
  const tabs = state.routes.filter((r) => r.name in ITEMS);
  const press = (key: string) => {
    const e = emitter.emit({ type: "tabPress", target: key, canPreventDefault: true });
    if (key !== focused && !e.defaultPrevented) navigateToTab(key);
  };
  return (
    <View
      accessibilityRole="tablist"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: size.tabbar + insets.bottom,
        paddingBottom: insets.bottom,
        flexDirection: "row",
        backgroundColor: t.c.card,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: t.c.line,
      }}
    >
      {tabs.map((r) => {
        const [label, icon] = ITEMS[r.name];
        return (
          <Item
            key={r.key}
            label={label}
            icon={icon}
            on={r.key === focused}
            onPress={() => press(r.key)}
          />
        );
      })}
    </View>
  );
}
