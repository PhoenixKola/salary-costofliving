import React from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { makeStyles, radius, useTheme } from "../theme";
import { Press } from "../components/Press";
import { Txt } from "../components/Txt";
import type { IconName } from "../components/ui";

export type TabMeta = Record<string, { icon: IconName; active: IconName; label: string }>;

/** Docked bar. Routes without an entry in `meta`, like Settings, are not shown. */
export function TabBar({ state, navigation, meta }: BottomTabBarProps & { meta: TabMeta }) {
  const insets = useSafeAreaInsets();
  const { c } = useTheme();
  const s = useStyles();
  return (
    <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 6) }]} accessibilityRole="tablist">
      {state.routes.map((route, i) => {
        const tab = meta[route.name];
        if (!tab) return null;
        const on = state.index === i;
        return (
          <Press
            key={route.key}
            outer={{ flex: 1 }}
            style={s.item}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: on }}
            onPress={() => {
              const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!on && !event.defaultPrevented) navigation.navigate(route.name);
            }}
          >
            <View style={[s.icon, on && { backgroundColor: c.paySoft }]}>
              <Ionicons name={on ? tab.active : tab.icon} size={21} color={on ? c.pay : c.faint} />
            </View>
            <Txt
              v="label"
              numberOfLines={1}
              maxFontSizeMultiplier={1.1}
              color={on ? c.ink : c.faint}
              style={{ fontSize: 12, lineHeight: 16 }}
            >
              {tab.label}
            </Txt>
          </Press>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  bar: {
    flexDirection: "row",
    paddingTop: 6,
    paddingHorizontal: 6,
    backgroundColor: c.surface,
    borderTopWidth: 1,
    borderTopColor: c.line
  },
  item: { alignItems: "center", gap: 2, minHeight: 50 },
  icon: { width: 56, height: 30, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" }
}));
