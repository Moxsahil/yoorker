import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { SessionProvider, useSession } from "@/api/session";
import { SHEETS } from "@/gallery";
import { LocationProvider } from "@/location";
import { figtree, ThemeProvider, useTheme } from "@/theme";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

function SignOutRedirect() {
  const { status } = useSession();
  const was = useRef(status);
  useEffect(() => {
    if (was.current === "in" && status === "out") {
      router.replace({ pathname: "/[screen]", params: { screen: "signin" } });
    }
    was.current = status;
  }, [status]);
  return null;
}

function Nav() {
  const t = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.c.canvas } }}>
      <Stack.Screen
        name="[screen]"
        options={({ route }) => {
          const screen = (route.params as { screen?: string } | undefined)?.screen ?? "";
          if (SHEETS.includes(screen)) {
            return {
              presentation: "transparentModal",
              animation: "fade",
              contentStyle: { backgroundColor: "transparent" },
            };
          }
          if (screen === "signin") return { animation: "fade" };
          return {};
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts(figtree);
  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => undefined);
  }, [loaded, error]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => focusManager.setFocused(s === "active"));
    return () => sub.remove();
  }, []);
  if (!loaded && !error) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <LocationProvider>
            <ThemeProvider>
              <SignOutRedirect />
              <Nav />
            </ThemeProvider>
          </LocationProvider>
        </SessionProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
