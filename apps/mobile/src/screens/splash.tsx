import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import { face } from "../theme";

const SPLASH_GREEN = "#0a6b45";
const VOLT = "#c8f25a";
const BALL = 88;
const RISE = 64;
const TOTAL = 2300;
const settle = Easing.bezier(0.2, 0.8, 0.2, 1);

function Ball() {
  return (
    <Svg width={BALL} height={BALL} viewBox="0 0 88 88">
      <Circle cx={44} cy={44} r={44} fill={VOLT} />
      <Path
        d="M6 30c26 14 50 14 76 0M6 58c26-14 50-14 76 0"
        fill="none"
        stroke="#121412"
        strokeOpacity={0.4}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <Circle cx={30} cy={26} r={14} fill="#ffffff" opacity={0.22} />
    </Svg>
  );
}

export function Splash() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduce = useReducedMotion();

  const hop = useSharedValue(0);
  const squash = useSharedValue(0);
  const ripple = useSharedValue(0);
  const lift = useSharedValue(0);
  const word = useSharedValue(0);
  const line = useSharedValue(0);
  const bar = useSharedValue(0);

  useEffect(() => {
    const next = () => router.replace({ pathname: "/[screen]", params: { screen: "signin" } });
    if (reduce) {
      lift.value = 1;
      word.value = 1;
      line.value = 1;
      bar.value = 1;
      const id = setTimeout(next, 1200);
      return () => clearTimeout(id);
    }
    hop.value = withSequence(
      withTiming(-1, { duration: 240, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 200, easing: Easing.in(Easing.quad) }),
    );
    squash.value = withDelay(
      440,
      withSequence(withTiming(1, { duration: 70 }), withSpring(0, { damping: 7, stiffness: 260 })),
    );
    ripple.value = withDelay(
      440,
      withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }),
    );
    lift.value = withDelay(760, withTiming(1, { duration: 560, easing: settle }));
    word.value = withDelay(880, withTiming(1, { duration: 520, easing: settle }));
    line.value = withDelay(1120, withTiming(1, { duration: 460, easing: settle }));
    bar.value = withTiming(1, { duration: TOTAL - 150, easing: Easing.inOut(Easing.quad) });
    const id = setTimeout(next, TOTAL);
    return () => clearTimeout(id);
  }, [reduce, hop, squash, ripple, lift, word, line, bar]);

  const cy = height / 2;
  const group = useAnimatedStyle(() => ({ transform: [{ translateY: -RISE * lift.value }] }));
  const ball = useAnimatedStyle(() => ({
    transform: [
      { translateY: 22 * hop.value },
      { scaleX: 1 + 0.14 * squash.value },
      { scaleY: 1 - 0.14 * squash.value },
    ],
  }));
  const shadow = useAnimatedStyle(() => ({
    opacity: 0.28 + 0.12 * hop.value,
    transform: [{ scaleX: 1 + 0.35 * hop.value }],
  }));
  const ring = useAnimatedStyle(() => ({
    opacity: ripple.value === 0 ? 0 : 0.5 * (1 - ripple.value),
    transform: [{ scale: 0.7 + 1.3 * ripple.value }],
  }));
  const wordmark = useAnimatedStyle(() => ({
    opacity: word.value,
    transform: [{ translateY: 18 * (1 - word.value) }],
  }));
  const tagline = useAnimatedStyle(() => ({
    opacity: line.value * 0.84,
    transform: [{ translateY: 10 * (1 - line.value) }],
  }));
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: bar.value }] }));

  return (
    <Pressable
      accessibilityLabel="Yoorker. Book the exact slot you want."
      onPress={() => router.replace({ pathname: "/[screen]", params: { screen: "signin" } })}
      style={{ flex: 1, backgroundColor: SPLASH_GREEN }}
    >
      <StatusBar style="light" />
      <View style={[StyleSheet.absoluteFill, { flexDirection: "row" }]}>
        {Array.from({ length: Math.ceil(width / 44) }, (_, i) => (
          <View
            key={i}
            style={{ width: 44, backgroundColor: i % 2 ? "rgba(0, 0, 0, 0.06)" : "transparent" }}
          />
        ))}
      </View>
      <LinearGradient
        colors={["rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0.28)"]}
        start={{ x: 0.5, y: 0.35 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View
        style={[
          { position: "absolute", left: 0, right: 0, top: cy - BALL / 2, alignItems: "center" },
          group,
        ]}
      >
        <Animated.View
          style={[
            {
              position: "absolute",
              top: BALL / 2 - 70,
              width: 140,
              height: 140,
              borderRadius: 70,
              borderWidth: 2,
              borderColor: "#ffffff",
            },
            ring,
          ]}
        />
        <Animated.View
          style={[
            {
              position: "absolute",
              top: BALL - 6,
              width: 64,
              height: 12,
              borderRadius: 6,
              backgroundColor: "#03251a",
            },
            shadow,
          ]}
        />
        <Animated.View style={ball}>
          <Ball />
        </Animated.View>
      </Animated.View>

      <View
        style={{
          position: "absolute",
          left: 24,
          right: 24,
          top: cy + BALL / 2 - RISE + 30,
          alignItems: "center",
        }}
      >
        <Animated.Text
          style={[
            {
              fontFamily: face(800),
              fontSize: 48,
              lineHeight: 54,
              letterSpacing: -1.6,
              color: "#ffffff",
            },
            wordmark,
          ]}
        >
          Yoorker
        </Animated.Text>
        <Animated.Text
          style={[
            { fontFamily: face(500), fontSize: 17, lineHeight: 24, color: "#ffffff", marginTop: 6 },
            tagline,
          ]}
        >
          Book the exact slot you want
        </Animated.Text>
      </View>

      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: insets.bottom + 36,
          alignItems: "center",
          gap: 14,
        }}
      >
        <View
          style={{
            width: 96,
            height: 3,
            borderRadius: 2,
            backgroundColor: "rgba(255, 255, 255, 0.2)",
            overflow: "hidden",
          }}
        >
          <Animated.View
            style={[
              {
                width: 96,
                height: 3,
                borderRadius: 2,
                backgroundColor: VOLT,
                transformOrigin: "left",
              },
              fill,
            ]}
          />
        </View>
        <Text style={{ fontFamily: face(500), fontSize: 13, color: "rgba(255, 255, 255, 0.62)" }}>
          Turfs and courts near you, in any city
        </Text>
      </View>
    </Pressable>
  );
}
