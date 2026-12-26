import React from "react";
import { StyleSheet, useColorScheme } from "react-native";
import { useSettings } from "../context/SettingsContext";

/**
 * Colour carries meaning across the app: `pay` (green) is money coming in,
 * `price` (vermilion) is what things cost. Neither is used as decoration.
 */
const light = {
  bg: "#EFF2EE",
  surface: "#FFFFFF",
  sunken: "#E2E8E2",
  raised: "#FFFFFF",
  line: "#D3DBD4",
  ink: "#12211C",
  sub: "#47564F",
  faint: "#5F6E67",
  pay: "#0E7A5A",
  paySoft: "#D3EBE1",
  price: "#BC3D1B",
  priceSoft: "#F8DFD6",
  primary: "#12463B",
  onPrimary: "#F3F8F4",
  scrim: "rgba(10,24,19,0.5)",
  spend: { rent: "#12463B", food: "#3C9F7F", utilities: "#D79A1E", transport: "#C4532F", other: "#6B7FB8" }
};

export type Palette = typeof light;

const dark: Palette = {
  bg: "#0A1310",
  surface: "#121F1A",
  sunken: "#1C2C26",
  raised: "#344F44",
  line: "#263A32",
  ink: "#EAF2ED",
  sub: "#A8B8B0",
  faint: "#8A9D94",
  pay: "#5AD3A6",
  paySoft: "#15382C",
  price: "#FF8A66",
  priceSoft: "#3B2019",
  primary: "#5AD3A6",
  onPrimary: "#06201A",
  scrim: "rgba(0,0,0,0.65)",
  spend: { rent: "#5AD3A6", food: "#2F9474", utilities: "#E9B949", transport: "#FF8A66", other: "#93A5DB" }
};

/** The engraved green panel looks the same in both themes. */
export const note = {
  bg: "#103E34",
  line: "#2E7B68",
  ink: "#F2F7F3",
  sub: "#A9C8BC",
  well: "rgba(255,255,255,0.09)",
  pay: "#7FE0B8",
  price: "#FFA084"
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };

export const fonts = {
  medium: "Manrope_500Medium",
  semibold: "Manrope_600SemiBold",
  bold: "Manrope_700Bold",
  display: "BricolageGrotesque_700Bold",
  displayHeavy: "BricolageGrotesque_800ExtraBold"
};

const ThemeContext = React.createContext<{ c: Palette; isDark: boolean }>({ c: light, isDark: false });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const { themeMode } = useSettings();
  const isDark = themeMode === "system" ? system === "dark" : themeMode === "dark";
  const value = React.useMemo(() => ({ c: isDark ? dark : light, isDark }), [isDark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => React.useContext(ThemeContext);

/** Builds a stylesheet hook with one cached sheet per palette. */
export function makeStyles<T extends StyleSheet.NamedStyles<T>>(build: (c: Palette) => T) {
  const cache = new Map<Palette, T>();
  return () => {
    const { c } = useTheme();
    let sheet = cache.get(c);
    if (!sheet) {
      sheet = StyleSheet.create(build(c));
      cache.set(c, sheet);
    }
    return sheet;
  };
}
