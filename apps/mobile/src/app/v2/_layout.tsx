import { useFonts } from "expo-font";
import { Stack } from "expo-router";

import { SHEETS } from "@/v2/gallery";
import { figtree, useV2, V2ThemeProvider } from "@/v2/theme";

function Nav() {
  const t = useV2();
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
          return {};
        }}
      />
    </Stack>
  );
}

export default function V2Layout() {
  const [loaded, error] = useFonts(figtree);
  if (!loaded && !error) return null;
  return (
    <V2ThemeProvider>
      <Nav />
    </V2ThemeProvider>
  );
}
