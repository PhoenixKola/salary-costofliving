import React from "react";
import { Animated, Easing, View } from "react-native";
import { makeStyles, radius, space, useTheme } from "../theme";
import { Press } from "./Press";
import { Txt } from "./Txt";
import { useReducedMotion } from "./useReducedMotion";

/** Bar that grows to `share` (0 to 1) of its track. */
function Fill({ share, color, height }: { share: number; color: string; height: number }) {
  const anim = React.useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  React.useEffect(() => {
    Animated.timing(anim, {
      toValue: share,
      duration: reduced ? 0 : 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false
    }).start();
  }, [anim, share, reduced]);
  const width = anim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"], extrapolate: "clamp" });
  return <Animated.View style={{ width, height, borderRadius: 3, backgroundColor: color }} />;
}

export type Bar = {
  key: string;
  label: string;
  value: number;
  text: string;
  color: string;
  strong?: boolean;
  hint?: string;
};

/** Ranked horizontal bars that share one scale. */
export function BarList({ bars, onPress }: { bars: Bar[]; onPress?: (key: string) => void }) {
  const s = useStyles();
  const { c } = useTheme();
  const max = Math.max(...bars.map((b) => Math.abs(b.value)), 1e-9);
  return (
    <View style={{ gap: space.md + 2 }}>
      {bars.map((b) => {
        const content = (
          <View accessible accessibilityLabel={`${b.label}: ${b.text}`} style={{ gap: 6 }}>
            <View style={s.row}>
              <Txt v={b.strong ? "strong" : "body"} color={b.strong ? c.ink : c.sub} style={{ flex: 1 }}>
                {b.label}
              </Txt>
              <Txt v="strong">{b.text}</Txt>
            </View>
            <View style={s.track}>
              <Fill share={Math.abs(b.value) / max} color={b.color} height={b.strong ? 10 : 6} />
            </View>
            {b.hint ? (
              <Txt v="small" color={c.faint}>
                {b.hint}
              </Txt>
            ) : null}
          </View>
        );
        return onPress ? (
          <Press key={b.key} onPress={() => onPress(b.key)} accessibilityLabel={`${b.label}: ${b.text}`}>
            {content}
          </Press>
        ) : (
          <View key={b.key}>{content}</View>
        );
      })}
    </View>
  );
}

/** One bar split into parts of a whole. */
export function StackBar({ parts, height = 22 }: { parts: { key: string; value: number; color: string }[]; height?: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 2, height, borderRadius: radius.sm, overflow: "hidden" }}>
      {parts
        .filter((p) => p.value > 0)
        .map((p) => (
          <View key={p.key} style={{ flexGrow: p.value, flexBasis: 0, backgroundColor: p.color }} />
        ))}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: { flexDirection: "row", alignItems: "baseline", gap: space.md },
  track: { backgroundColor: c.sunken, borderRadius: 3 }
}));
