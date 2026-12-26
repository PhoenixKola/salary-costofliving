import React from "react";
import { PanResponder, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import type { DatedPoint } from "../types";
import { useTheme } from "../theme";
import { niceTicks, smoothPath } from "./chartPath";
import { tick } from "./Press";
import { Txt } from "./Txt";

export type ChartLine = { color: string; values: number[] };

type Props = {
  /** Supplies the shared time axis. Every line has one value per point. */
  points: DatedPoint[];
  lines: ChartLine[];
  formatTick: (v: number) => string;
  /** The inspected index while a finger is down, otherwise null. */
  onInspect: (index: number | null) => void;
  label: string;
  height?: number;
};

const AXIS_X = 22;
const PAD = 8;
const TICK_CHAR = 6.5;

export function LineChart({ points, lines, formatTick, onInspect, label, height = 220 }: Props) {
  const { c } = useTheme();
  const gradient = `fill${React.useId().replace(/\W/g, "")}`;
  const [width, setWidth] = React.useState(0);
  const [active, setActive] = React.useState<number | null>(null);
  const n = points.length;
  const plotH = height - AXIS_X;

  const all = lines.flatMap((l) => l.values);
  const ticks = niceTicks(Math.min(...all), Math.max(...all));
  const left = PAD + Math.max(...ticks.map((v) => formatTick(v).length)) * TICK_CHAR;
  const plotW = width - left - PAD;

  const inspect = (index: number | null) => {
    if (index === active) return;
    if (index !== null) tick();
    setActive(index);
    onInspect(index);
  };
  const inspectAt = (x: number) => {
    // Browsers leave locationX out of plain touch events.
    if (!Number.isFinite(x) || plotW <= 0) return;
    inspect(Math.min(n - 1, Math.max(0, Math.round(((x - left) / plotW) * (n - 1)))));
  };

  // The responder is created once, so it reads the current handlers from a ref.
  const handlers = React.useRef({ inspect, inspectAt });
  handlers.current = { inspect, inspectAt };
  const pan = React.useRef(
    PanResponder.create({
      // Claim sideways drags only, so the page still scrolls over the chart.
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (e) => handlers.current.inspectAt(e.nativeEvent.locationX),
      onPanResponderRelease: () => handlers.current.inspect(null),
      onPanResponderTerminate: () => handlers.current.inspect(null)
    })
  ).current;

  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const x = (i: number) => left + (i / (n - 1)) * plotW;
  const y = (v: number) => PAD + (1 - (v - lo) / (hi - lo)) * (plotH - PAD * 2);

  const years = points.flatMap((p, i) =>
    i > 0 && p.date.getFullYear() !== points[i - 1].date.getFullYear() ? [{ i, year: p.date.getFullYear() }] : []
  );
  const every = Math.ceil(years.length / 6);
  const shownIndex = active ?? n - 1;

  return (
    <View
      style={{ height }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
    >
      {width > 0 ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={width} height={plotH}>
            <Defs>
              <LinearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={lines[0].color} stopOpacity={0.2} />
                <Stop offset="1" stopColor={lines[0].color} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {ticks.map((v) => (
              <Line key={v} x1={left - PAD} x2={width} y1={y(v)} y2={y(v)} stroke={c.line} strokeWidth={v === 0 ? 1.5 : 0.75} />
            ))}
            {lines.map((line, k) => {
              const d = smoothPath(line.values.map((v, i) => ({ x: x(i), y: y(v) })));
              return (
                <React.Fragment key={line.color}>
                  {k === 0 ? (
                    <Path d={`${d}L${x(n - 1)} ${plotH - PAD}L${x(0)} ${plotH - PAD}Z`} fill={`url(#${gradient})`} />
                  ) : null}
                  <Path d={d} stroke={line.color} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </React.Fragment>
              );
            })}
            {active !== null ? (
              <Line x1={x(active)} x2={x(active)} y1={0} y2={plotH} stroke={c.faint} strokeWidth={1} />
            ) : null}
            {lines.map((line) => (
              <Circle
                key={line.color}
                cx={x(shownIndex)}
                cy={y(line.values[shownIndex])}
                r={5}
                fill={line.color}
                stroke={c.surface}
                strokeWidth={2}
              />
            ))}
          </Svg>
          {ticks.map((v) => (
            <Txt key={v} v="small" color={c.faint} style={[styles.yTick, { top: y(v) - 7 }]}>
              {formatTick(v)}
            </Txt>
          ))}
          {years
            .filter((_, i) => (years.length - 1 - i) % every === 0)
            .map(({ i, year }) => (
              <Txt
                key={year}
                v="small"
                color={c.faint}
                style={[styles.xTick, { left: Math.min(x(i) - 20, width - 40) }]}
              >
                {year}
              </Txt>
            ))}
        </View>
      ) : null}
      <View
        style={StyleSheet.absoluteFill}
        onTouchStart={(e) => inspectAt(e.nativeEvent.locationX)}
        onTouchEnd={() => inspect(null)}
        onTouchCancel={() => inspect(null)}
        {...pan.panHandlers}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  yTick: { position: "absolute", left: 0, fontSize: 11, lineHeight: 14 },
  xTick: { position: "absolute", bottom: 0, width: 40, textAlign: "center", fontSize: 11, lineHeight: 14 }
});
