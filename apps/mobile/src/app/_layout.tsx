import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { StoreProvider, useStore } from "@/state/store";
import { fonts, ThemeProvider, useTheme } from "@/theme";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const NO_ANIM = [
  "home",
  "nearby",
  "bookings",
  "profile",
  "profile-b",
  "no-bookings",
  "location-off",
];
const FADE = ["book", "sign-in", "slot-taken", "splash"];
const MODAL = ["place", "filters", "rate", "payment"];

function Nav() {
  const t = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.c.bg } }}>
      {NO_ANIM.map((n) => (
        <Stack.Screen key={n} name={n} options={{ animation: "none" }} />
      ))}
      {FADE.map((n) => (
        <Stack.Screen key={n} name={n} options={{ animation: "fade" }} />
      ))}
      {MODAL.map((n) => (
        <Stack.Screen key={n} name={n} options={{ animation: "slide_from_bottom" }} />
      ))}
    </Stack>
  );
}

function Themed() {
  const { themePref } = useStore();
  return (
    <ThemeProvider pref={themePref}>
      <Nav />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts(fonts);
  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => undefined);
  }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StoreProvider>
        <Themed />
      </StoreProvider>
    </GestureHandlerRootView>
  );
}
