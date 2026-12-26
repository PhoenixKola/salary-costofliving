import React from "react";
import { View } from "react-native";
import { useData, type Economy } from "../context/DataContext";
import { useSettings } from "../context/SettingsContext";
import { last, sliceYears, valueAt, yoySeries } from "../lib/stats";
import type { DatedPoint } from "../types";
import { space, useTheme } from "../theme";
import { AdSlot } from "../components/AdSlot";
import { BarList } from "../components/Bars";
import { LineChart, type ChartLine } from "../components/LineChart";
import { Screen } from "../components/Screen";
import { Txt } from "../components/Txt";
import { Chips, Panel, SectionTitle, Segmented, Sheet } from "../components/ui";

type Metric = "inflation" | "index" | "wage" | "real";
type Range = "1" | "3" | "all";

const inYears = (range: Range) => (range === "all" ? null : Number(range));

function Explorer({ eco }: { eco: Economy }) {
  const { t, f } = useSettings();
  const { c } = useTheme();
  const [view, setView] = React.useState<Metric>("inflation");
  const [range, setRange] = React.useState<Range>("3");
  const [at, setAt] = React.useState<number | null>(null);

  const model = React.useMemo(() => {
    const years = inYears(range);
    const one = (points: DatedPoint[], color: string, format: (v: number) => string, explain: string) => ({
      points,
      lines: [{ color, values: points.map((p) => p.v) }] as ChartLine[],
      format,
      explain
    });
    if (view === "inflation") return one(sliceYears(eco.inflation, years), c.price, (v) => f.pct(v), t.explainInflation);
    if (view === "index") return one(sliceYears(eco.cpi, years), c.price, (v) => f.fixed(v, 1), t.explainIndex);
    if (view === "wage") return one(sliceYears(eco.wage, years), c.pay, f.money, t.explainWage);
    const real = sliceYears(eco.real, years);
    const format = (v: number) => f.fixed(v, 1);
    return {
      points: real as DatedPoint[],
      lines: [
        { color: c.pay, values: real.map((p) => p.v) },
        { color: c.spend.other, values: real.map((p) => p.nominal) }
      ],
      format,
      explain: t.explainReal
    };
  }, [eco, view, range, c, f, t]);

  const { points, lines, format, explain } = model;
  const i = Math.min(at ?? points.length - 1, points.length - 1);
  const point = points[i];
  const tickFormat = (v: number) =>
    view === "inflation" ? f.pct(v, 0) : view === "wage" ? f.int(v) : f.fixed(v, 0);

  return (
    <Panel>
      <Chips
        bleed={space.lg}
        value={view}
        onChange={(v) => {
          setAt(null);
          setView(v);
        }}
        options={[
          { key: "inflation", label: t.viewInflation },
          { key: "index", label: t.viewIndex },
          { key: "wage", label: t.viewWage },
          { key: "real", label: t.viewReal }
        ]}
      />
      {point ? (
        <View>
          <Txt v="label" color={c.sub}>
            {f.period(point.t)}
          </Txt>
          <Txt v="figure" color={lines[0].color}>
            {format(lines[0].values[i])}
          </Txt>
          {view === "real" ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: space.lg }}>
              <Txt v="label" color={c.pay}>
                {t.legendReal}: {format(lines[0].values[i])}
              </Txt>
              <Txt v="label" color={c.spend.other}>
                {t.legendNominal}: {format(lines[1].values[i])}
              </Txt>
            </View>
          ) : null}
          <Txt v="small" color={c.faint}>
            {explain}
          </Txt>
        </View>
      ) : null}
      {points.length > 1 ? (
        <LineChart
          key={`${view}-${range}`}
          points={points}
          lines={lines}
          formatTick={tickFormat}
          onInspect={setAt}
          label={`${explain}. ${f.period(point.t)}: ${format(lines[0].values[i])}`}
        />
      ) : null}
      <Segmented
        value={range}
        onChange={(r) => {
          setAt(null);
          setRange(r);
        }}
        options={[
          { key: "1", label: t.range1 },
          { key: "3", label: t.range3 },
          { key: "all", label: t.rangeAll }
        ]}
      />
    </Panel>
  );
}

function Categories({ eco }: { eco: Economy }) {
  const { t, f } = useSettings();
  const { c } = useTheme();
  const [open, setOpen] = React.useState<string | null>(null);
  const [at, setAt] = React.useState<number | null>(null);
  const ranked = eco.divisions
    .filter((d): d is typeof d & { yoy: number } => d.yoy !== null)
    .sort((a, b) => b.yoy - a.yoy);
  const chosen = ranked.find((d) => d.code === open);
  const history = React.useMemo(() => (chosen ? yoySeries(chosen.index) : []), [chosen]);
  const i = at ?? history.length - 1;
  if (!ranked.length) return null;

  return (
    <Panel>
      <SectionTitle title={t.categoriesTitle} sub={t.categoriesSub(f.period(last(eco.cpi)?.t ?? ""))} />
      <BarList
        onPress={(code) => {
          setAt(null);
          setOpen(code);
        }}
        bars={ranked.map((d) => ({
          key: d.code,
          label: t.divisions[d.code],
          value: d.yoy,
          text: f.signedPct(d.yoy),
          color: d.yoy > 0 ? c.price : c.pay
        }))}
      />
      <Sheet open={!!chosen} title={chosen ? t.divisions[chosen.code] : ""} onClose={() => setOpen(null)}>
        {history.length > 1 ? (
          <>
            <View>
              <Txt v="label" color={c.sub}>
                {f.period(history[i].t)}
              </Txt>
              <Txt v="figure" color={history[i].v > 0 ? c.price : c.pay}>
                {f.signedPct(history[i].v)}
              </Txt>
              <Txt v="small" color={c.faint}>
                {t.explainInflation}
              </Txt>
            </View>
            <LineChart
              points={history}
              lines={[{ color: c.price, values: history.map((p) => p.v) }]}
              formatTick={(v) => f.pct(v, 0)}
              onInspect={setAt}
              label={`${t.explainInflation}. ${f.period(history[i].t)}: ${f.signedPct(history[i].v)}`}
            />
          </>
        ) : null}
      </Sheet>
    </Panel>
  );
}

const MACHINE_AMOUNT = 10000;

function MoneyMachine({ eco }: { eco: Economy }) {
  const { t, f } = useSettings();
  const { c } = useTheme();
  const now = last(eco.cpi);
  const years = [...new Set(eco.cpi.filter((p) => p.date.getMonth() === 0).map((p) => p.date.getFullYear()))];
  const [picked, setPicked] = React.useState<number | null>(null);
  const year = picked ?? years[0];
  const then = year ? valueAt(eco.cpi, new Date(year, 0, 1)) : null;
  if (!now || !then) return null;
  return (
    <Panel>
      <SectionTitle title={t.machineTitle} />
      <Chips
        bleed={space.lg}
        value={String(year)}
        onChange={(y) => setPicked(Number(y))}
        options={years.map((y) => ({ key: String(y), label: String(y) }))}
      />
      <View>
        <Txt color={c.sub}>{t.machineBody(f.money(MACHINE_AMOUNT), year)}</Txt>
        <Txt v="figure" color={c.price}>
          {f.money((MACHINE_AMOUNT * now.v) / then)}
        </Txt>
      </View>
    </Panel>
  );
}

export function PricesScreen() {
  const { t } = useSettings();
  const { c } = useTheme();
  const { eco } = useData();
  return (
    <Screen title={t.pricesTitle}>
      {eco ? (
        <>
          <Explorer eco={eco} />
          <Categories eco={eco} />
          <MoneyMachine eco={eco} />
          <Txt v="small" color={c.faint}>
            {t.sourceInstat}
          </Txt>
          <AdSlot />
        </>
      ) : null}
    </Screen>
  );
}
