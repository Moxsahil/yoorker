import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useEffect, useRef, useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon, type IconName } from "./icons";
import { radius, size, type, useV2 } from "./theme";
import { Glass, tabBarSpace } from "./ui";

const ITEMS: Record<string, [string, IconName]> = {
  home: ["Home", "house"],
  explore: ["Explore", "compass"],
  bookings: ["Bookings", "ticket"],
  profile: ["Profile", "user-circle"],
};

const PAD = 6;
const FLOW = { damping: 16, stiffness: 190, mass: 0.9 };
const SETTLE = { damping: 12, stiffness: 150 };

function usePress(on: boolean) {
  const still = useReducedMotion();
  const scale = useSharedValue(1);
  const was = useRef(on);
  useEffect(() => {
    if (on && !was.current && !still) {
      scale.set(withSequence(withTiming(1.14, { duration: 130 }), withSpring(1, FLOW)));
    }
    was.current = on;
  }, [on, still, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return {
    style,
    handlers: {
      onPressIn: () => {
        if (!still) scale.set(withTiming(0.88, { duration: 90 }));
      },
      onPressOut: () => {
        if (!still) scale.set(withSpring(1, FLOW));
      },
    },
  };
}

function Item({
  label,
  icon,
  on,
  onPress,
}: {
  label: string;
  icon: IconName;
  on: boolean;
  onPress: () => void;
}) {
  const t = useV2();
  const press = usePress(on);
  const color = on ? t.c.brand : t.c.onGlass;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      accessibilityLabel={label}
      onPress={onPress}
      {...press.handlers}
      style={{ flex: 1, zIndex: 1, alignItems: "center", justifyContent: "center" }}
    >
      <Animated.View style={[{ alignItems: "center", gap: 1 }, press.style]}>
        <Icon name={icon} size={24} fill={on} color={color} />
        <Text style={[type.micro, { color }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

function Lens({ index, count, width }: { index: number; count: number; width: number }) {
  const t = useV2();
  const still = useReducedMotion();
  const shown = index >= 0;
  const start = Math.max(index, 0);
  const last = useRef(start);
  const pos = useSharedValue(start);
  const goal = useSharedValue(start);
  const lift = useSharedValue(0);
  const alpha = useSharedValue(shown ? 1 : 0);
  useEffect(() => {
    alpha.set(still ? (shown ? 1 : 0) : withTiming(shown ? 1 : 0, { duration: 160 }));
    if (!shown || index === last.current) return;
    last.current = index;
    goal.set(index);
    if (still) {
      pos.set(index);
      return;
    }
    pos.set(withSpring(index, FLOW));
    lift.set(withSequence(withTiming(1, { duration: 120 }), withSpring(0, SETTLE)));
  }, [index, shown, still, pos, goal, lift, alpha]);
  const w = width / count;
  const style = useAnimatedStyle(() => {
    const travel = Math.min(Math.abs(pos.get() - goal.get()), 1.4);
    return {
      opacity: alpha.get(),
      transform: [
        { translateX: pos.get() * w },
        { scaleX: 1 + travel * 0.32 + lift.get() * 0.06 },
        { scaleY: 1 - travel * 0.16 + lift.get() * 0.08 },
      ],
    };
  });
  if (!width) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          top: PAD,
          bottom: PAD,
          left: PAD,
          width: w,
          borderRadius: radius.full,
          backgroundColor: t.c.fill,
        },
        style,
      ]}
    />
  );
}

const surface = (t: ReturnType<typeof useV2>) =>
  ({
    height: size.tabbar,
    borderRadius: radius.full,
    overflow: "hidden",
    boxShadow: t.shadow2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.c.line,
  }) as const;

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const t = useV2();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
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
      style={{
        position: "absolute",
        left: 16,
        right: 16,
        bottom: tabBarSpace(insets.bottom) - size.tabbar,
      }}
    >
      <View
        accessibilityRole="tablist"
        onLayout={(e) => setWidth(e.nativeEvent.layout.width - PAD * 2)}
        style={[surface(t), { flexDirection: "row", padding: PAD }]}
      >
        <Glass />
        <Lens index={tabs.findIndex((r) => r.key === focused)} count={tabs.length} width={width} />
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
    </View>
  );
}
