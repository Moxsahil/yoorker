import { createContext, useContext, useMemo, type ReactNode } from "react";
import { Platform, useColorScheme, type ViewStyle } from "react-native";

export const palette = {
  light: {
    bgp: "#FFFFFF",
    bg: "#F2F2EF",
    surface: "#FFFFFF",
    surface2: "#F6F6F4",
    ink: "#111318",
    ink2: "#3A3E46",
    sub: "#5F636B",
    sub2: "#8C9098",
    line: "rgba(17,19,24,0.08)",
    line2: "rgba(17,19,24,0.18)",
    fill: "rgba(17,19,24,0.055)",
    fill2: "rgba(17,19,24,0.085)",
    seg: "#FFFFFF",
    red: "#B5122B",
    redt: "#A30F28",
    redtint: "rgba(181,18,43,0.08)",
    onink: "#FFFFFF",
    oninks: "rgba(255,255,255,0.70)",
    green: "#11774A",
    greent: "rgba(17,119,74,0.10)",
    amber: "#8F5600",
    ambert: "rgba(214,140,20,0.14)",
    blue: "#1C5FD0",
    switchoff: "rgba(17,19,24,0.18)",
    scrim: "rgba(10,11,13,0.42)",
    mapbg: "#EFF1F1",
    glass: "rgba(255,255,255,0.55)",
    glassEdge: "rgba(255,255,255,0.9)",
  },
  dark: {
    bgp: "#0A0A0C",
    bg: "#0A0A0C",
    surface: "#18191D",
    surface2: "#212328",
    ink: "#F2F3F5",
    ink2: "#CDD0D6",
    sub: "#9DA1A9",
    sub2: "#6C7078",
    line: "rgba(255,255,255,0.08)",
    line2: "rgba(255,255,255,0.18)",
    fill: "rgba(255,255,255,0.075)",
    fill2: "rgba(255,255,255,0.11)",
    seg: "#3A3C42",
    red: "#D11F3D",
    redt: "#FF6B7F",
    redtint: "rgba(255,90,110,0.12)",
    onink: "#0A0A0C",
    oninks: "rgba(10,10,12,0.62)",
    green: "#45D08B",
    greent: "rgba(69,208,139,0.13)",
    amber: "#F0B44C",
    ambert: "rgba(240,180,76,0.14)",
    blue: "#6EA4FF",
    switchoff: "rgba(255,255,255,0.22)",
    scrim: "rgba(0,0,0,0.62)",
    mapbg: "#121417",
    glass: "rgba(40,42,48,0.62)",
    glassEdge: "rgba(255,255,255,0.16)",
  },
};

export type Colors = typeof palette.light;
export type ThemeName = "light" | "dark";
export type ThemePref = ThemeName | "auto";

export type Theme = {
  name: ThemeName;
  c: Colors;
  card: ViewStyle;
  lift: ViewStyle;
};

function build(name: ThemeName): Theme {
  const c = palette[name];
  const card: ViewStyle =
    name === "light"
      ? Platform.select({
          android: { elevation: 2 },
          default: {
            shadowColor: "#111318",
            shadowOpacity: 0.07,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
          },
        })!
      : { borderWidth: 1, borderColor: "rgba(255,255,255,0.06)" };
  const lift: ViewStyle =
    name === "light"
      ? Platform.select({
          android: { elevation: 8 },
          default: {
            shadowColor: "#111318",
            shadowOpacity: 0.16,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 10 },
          },
        })!
      : { borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" };
  return { name, c, card, lift };
}

const themes = { light: build("light"), dark: build("dark") };

const ThemeCtx = createContext<Theme>(themes.light);

export function ThemeProvider({ pref, children }: { pref: ThemePref; children: ReactNode }) {
  const system = useColorScheme();
  const name: ThemeName = pref === "auto" ? (system === "dark" ? "dark" : "light") : pref;
  const value = useMemo(() => themes[name], [name]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export function ForceTheme({ name, children }: { name: ThemeName; children: ReactNode }) {
  return <ThemeCtx.Provider value={themes[name]}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);

export const fonts = {
  "Anek-400": require("../../assets/fonts/AnekLatin-400.ttf"),
  "Anek-500": require("../../assets/fonts/AnekLatin-500.ttf"),
  "Anek-600": require("../../assets/fonts/AnekLatin-600.ttf"),
  "Anek-700": require("../../assets/fonts/AnekLatin-700.ttf"),
  "Anek-800": require("../../assets/fonts/AnekLatin-800.ttf"),
};

export type Weight = 400 | 500 | 600 | 700 | 800;

export function family(weight: Weight = 400): string {
  return `Anek-${weight}`;
}
