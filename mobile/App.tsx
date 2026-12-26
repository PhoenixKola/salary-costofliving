import React from "react";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BricolageGrotesque_700Bold } from "@expo-google-fonts/bricolage-grotesque/700Bold";
import { BricolageGrotesque_800ExtraBold } from "@expo-google-fonts/bricolage-grotesque/800ExtraBold";
import { Manrope_500Medium } from "@expo-google-fonts/manrope/500Medium";
import { Manrope_600SemiBold } from "@expo-google-fonts/manrope/600SemiBold";
import { Manrope_700Bold } from "@expo-google-fonts/manrope/700Bold";
import { DataProvider } from "./src/context/DataContext";
import { SettingsProvider, useSettings } from "./src/context/SettingsContext";
import { startAds } from "./src/lib/ads";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { OnboardingScreen } from "./src/screens/OnboardingScreen";
import { ThemeProvider, useTheme } from "./src/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { ready, onboarded, update } = useSettings();
  const { c, isDark } = useTheme();
  const [initial, setInitial] = React.useState<"Home" | "Pay">("Home");
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold
  });
  const canShow = ready && (fontsLoaded || fontError !== null);

  React.useEffect(() => {
    if (canShow) SplashScreen.hideAsync().catch(() => {});
  }, [canShow]);

  React.useEffect(() => {
    if (ready && onboarded) startAds();
  }, [ready, onboarded]);

  React.useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
  }, [c]);

  if (!canShow) return null;
  if (!onboarded) {
    return (
      <OnboardingScreen
        onDone={(start) => {
          setInitial(start);
          update({ onboarded: true });
        }}
      />
    );
  }
  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <RootNavigator initial={initial} />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <ThemeProvider>
          <DataProvider>
            <Root />
          </DataProvider>
        </ThemeProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
