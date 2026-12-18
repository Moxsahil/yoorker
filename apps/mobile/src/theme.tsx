import {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
  Figtree_800ExtraBold,
} from "@expo-google-fonts/figtree";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useColorScheme, type TextStyle } from "react-native";

export const figtree = {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
  Figtree_800ExtraBold,
};

const light = {
  canvas: "#ffffff",
  surface: "#f6f7f5",
  card: "#ffffff",
  raised: "#ffffff",
  fill: "#eef0ec",
  line: "#e3e5e0",
  lineStrong: "#878c85",
  ink: "#121412",
  ink2: "#5e635d",
  ink3: "#a9ada6",
  brand: "#0a6b45",
  brandPressed: "#075236",
  brandSoft: "#e7f2ec",
  onBrand: "#ffffff",
  pitch: "#0a6b45",
  onPitch: "#ffffff",
  volt: "#c8f25a",
  onVolt: "#121412",
  danger: "#c8322b",
  dangerSoft: "#fdecea",
  warning: "#9a4a06",
  warningSoft: "#fef3c7",
  info: "#2457c5",
  infoSoft: "#eaf0fd",
  toastAccent: "#c8f25a",
  star: "#e29a00",
  glass: "rgba(255, 255, 255, 0.78)",
  onGlass: "#121412",
  scrim: "rgba(10, 12, 10, 0.44)",
};

export type Palette = typeof light;

const dark: Palette = {
  canvas: "#0b0d0b",
  surface: "#151815",
  card: "#1a1e1a",
  raised: "#30362f",
  fill: "#232823",
  line: "#2a2f2a",
  lineStrong: "#646a62",
  ink: "#f1f3ef",
  ink2: "#a3a9a1",
  ink3: "#5a6058",
  brand: "#3cc47c",
  brandPressed: "#2fa866",
  brandSoft: "#12291c",
  onBrand: "#06140c",
  pitch: "#11573a",
  onPitch: "#ffffff",
  volt: "#c8f25a",
  onVolt: "#121412",
  danger: "#f2665e",
  dangerSoft: "#3a1715",
  warning: "#f5a524",
  warningSoft: "#33260a",
  info: "#7aa2f7",
  infoSoft: "#16223d",
  toastAccent: "#0a6b45",
  star: "#f5b524",
  glass: "rgba(30, 34, 30, 0.74)",
  onGlass: "#f1f3ef",
  scrim: "rgba(0, 0, 0, 0.6)",
};

export type Weight = 400 | 500 | 600 | 700 | 800;

const FACES: Record<Weight, string> = {
  400: "Figtree_400Regular",
  500: "Figtree_500Medium",
  600: "Figtree_600SemiBold",
  700: "Figtree_700Bold",
  800: "Figtree_800ExtraBold",
};

export const face = (w: Weight) => FACES[w];

const style = (size: number, line: number, w: Weight, track = 0): TextStyle => ({
  fontFamily: FACES[w],
  fontSize: size,
  lineHeight: line,
  letterSpacing: track,
});

export const type = {
  display: style(34, 40, 700, -0.68),
  title1: style(28, 34, 700, -0.5),
  title2: style(22, 28, 700, -0.35),
  title3: style(18, 24, 600, -0.2),
  bodyLg: style(17, 24, 400),
  body: style(15, 22, 400),
  label: style(15, 20, 600),
  callout: style(14, 20, 500),
  caption: style(13, 18, 400),
  micro: style(11, 14, 600, 0.1),
};

export type TypeName = keyof typeof type;

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 } as const;

export const radius = { xs: 6, sm: 10, md: 12, lg: 16, xl: 28, full: 999 } as const;

export const size = { controlLg: 52, controlMd: 44, controlSm: 36, chip: 38, row: 56, tabbar: 64 };

export type Mode = "light" | "dark" | "system";

type Theme = {
  c: Palette;
  dark: boolean;
  mode: Mode;
  setMode: (m: Mode) => void;
  shadow1: string;
  shadow2: string;
};

const Ctx = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setMode] = useState<Mode>("system");
  const isDark = mode === "dark" || (mode === "system" && system === "dark");
  const value = useMemo<Theme>(
    () => ({
      c: isDark ? dark : light,
      dark: isDark,
      mode,
      setMode,
      shadow1: isDark
        ? "0px 1px 2px rgba(0, 0, 0, 0.4)"
        : "0px 1px 2px rgba(16, 24, 18, 0.06), 0px 2px 8px rgba(16, 24, 18, 0.05)",
      shadow2: isDark
        ? "0px 2px 6px rgba(0, 0, 0, 0.5), 0px 12px 32px rgba(0, 0, 0, 0.5)"
        : "0px 2px 6px rgba(16, 24, 18, 0.06), 0px 12px 32px rgba(16, 24, 18, 0.12)",
    }),
    [isDark, mode],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const t = useContext(Ctx);
  if (!t) throw new Error("useTheme must be used inside ThemeProvider");
  return t;
}
