import React from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useSettings } from "../context/SettingsContext";
import { note, radius, space } from "../theme";
import { Guilloche } from "../components/Guilloche";
import { Press } from "../components/Press";
import { Txt } from "../components/Txt";

export function OnboardingScreen({ onDone }: { onDone: (start: "Pay" | "Home") => void }) {
  const { t, lang, update } = useSettings();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const art = Math.min(width * 1.25, height * 0.75);

  return (
    <View style={{ flex: 1, backgroundColor: note.bg, overflow: "hidden" }}>
      <StatusBar style="light" />
      <View pointerEvents="none" style={{ position: "absolute", top: -art * 0.12, left: (width - art) / 2 }}>
        <Guilloche size={art} color="#3B8D78" />
      </View>
      <View style={{ paddingTop: insets.top + space.md, paddingHorizontal: space.xl, flexDirection: "row", justifyContent: "flex-end", gap: space.xs }}>
        {(["sq", "en"] as const).map((l) => (
          <Press
            key={l}
            onPress={() => update({ lang: l })}
            accessibilityRole="radio"
            accessibilityState={{ checked: lang === l }}
            style={{
              minHeight: 44,
              paddingHorizontal: space.lg,
              borderRadius: radius.pill,
              justifyContent: "center",
              backgroundColor: lang === l ? note.ink : note.bg
            }}
          >
            <Txt v="label" color={lang === l ? note.bg : note.ink}>
              {l === "sq" ? "Shqip" : "English"}
            </Txt>
          </Press>
        ))}
      </View>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "flex-end",
          paddingTop: height * 0.3,
          paddingHorizontal: space.xl,
          paddingBottom: insets.bottom + space.lg
        }}
      >
        <View style={{ gap: space.md, maxWidth: 520 }}>
          <Txt v="hero" color={note.ink} style={{ fontSize: 44, lineHeight: 48, letterSpacing: -1.2 }}>
            {t.onbTitle}
          </Txt>
          <Txt color={note.sub} style={{ fontSize: 16, lineHeight: 24 }}>
            {t.onbBody}
          </Txt>
          <Press
            onPress={() => onDone("Pay")}
            style={{
              marginTop: space.lg,
              minHeight: 54,
              borderRadius: radius.md,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: note.ink
            }}
          >
            <Txt v="strong" color={note.bg}>
              {t.onbStart}
            </Txt>
          </Press>
          <Press onPress={() => onDone("Home")} style={{ minHeight: 48, alignItems: "center", justifyContent: "center" }}>
            <Txt v="strong" color={note.ink}>
              {t.onbSkip}
            </Txt>
          </Press>
        </View>
      </ScrollView>
    </View>
  );
}
