import React from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { note } from "../theme";
import { useReducedMotion } from "./useReducedMotion";

const STEPS = 240;

/** One closed engraving line: a circle whose radius waves `lobes` times. */
function wave(size: number, radius: number, depth: number, lobes: number, phase: number): string {
  let d = "";
  for (let i = 0; i <= STEPS; i++) {
    const a = (i / STEPS) * Math.PI * 2;
    const r = (size / 2) * (radius + depth * Math.cos(lobes * a + phase));
    d += `${i ? "L" : "M"}${(size / 2 + r * Math.cos(a)).toFixed(1)} ${(size / 2 + r * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}Z`;
}

export function rosette(size: number): string {
  const paths: string[] = [];
  for (let k = 0; k < 6; k++) {
    const phase = (k / 6) * Math.PI * 2;
    paths.push(wave(size, 0.8, 0.17, 12, phase));
    paths.push(wave(size, 0.5, 0.14, 8, phase));
    if (k < 4) paths.push(wave(size, 0.24, 0.1, 6, (k / 4) * Math.PI * 2));
  }
  return paths.join("");
}

/** The interlaced rosette printed on banknotes, turning very slowly. */
export function Guilloche({ size, color = note.line }: { size: number; color?: string }) {
  const turn = React.useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  const d = React.useMemo(() => rosette(size), [size]);

  React.useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.timing(turn, { toValue: 1, duration: 180000, easing: Easing.linear, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [turn, reduced]);

  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  return (
    <Animated.View renderToHardwareTextureAndroid style={{ width: size, height: size, transform: [{ rotate }] }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width={size} height={size}>
          <Path d={d} stroke={color} strokeWidth={0.8} fill="none" />
        </Svg>
      </View>
    </Animated.View>
  );
}
