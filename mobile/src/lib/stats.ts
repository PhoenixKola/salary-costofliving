import type { DatedPoint, Payload, Point } from "../types";

const ROMAN: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4 };

/** "01-17" is a month; "III/23" is a quarter, dated to its last month. */
export function parsePeriod(t: string): Date | null {
  const m = t.match(/^(\d{2})-(\d{2})$/);
  if (m) return new Date(2000 + Number(m[2]), Number(m[1]) - 1, 1);
  const q = t.match(/^(I{1,3}|IV)\/(\d{2})$/);
  if (q) return new Date(2000 + Number(q[2]), ROMAN[q[1]] * 3 - 1, 1);
  return null;
}

export function toDated(points: Point[]): DatedPoint[] {
  return points
    .flatMap((p) => {
      const date = parsePeriod(p.t);
      return date && Number.isFinite(p.v) ? [{ ...p, date }] : [];
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function getSeries(payload: Payload | null, id: string): DatedPoint[] {
  return toDated(payload?.series.find((s) => s.id === id)?.points ?? []);
}

export function last<T>(list: T[]): T | null {
  return list.length ? list[list.length - 1] : null;
}

const monthKey = (d: Date) => d.getFullYear() * 12 + d.getMonth();

/** Percent change against the same period a year earlier, for every point. */
export function yoySeries(series: DatedPoint[]): DatedPoint[] {
  const byMonth = new Map(series.map((p) => [monthKey(p.date), p.v]));
  return series.flatMap((p) => {
    const before = byMonth.get(monthKey(p.date) - 12);
    return before ? [{ ...p, v: (p.v / before - 1) * 100 }] : [];
  });
}

/** Latest year-over-year change, only when last year's period exists. */
export function yoyNow(series: DatedPoint[]): number | null {
  const end = last(series);
  const yoy = last(yoySeries(series));
  return end && yoy && yoy.t === end.t ? yoy.v : null;
}

/** Value at `date`, or the closest one before it. */
export function valueAt(series: DatedPoint[], date: Date): number | null {
  let found: number | null = null;
  for (const p of series) {
    if (p.date.getTime() > date.getTime()) break;
    found = p.v;
  }
  return found;
}

export type RealPoint = DatedPoint & { nominal: number };

/** Wages with and without inflation, both starting at 100. */
export function realWageSeries(wage: DatedPoint[], cpi: DatedPoint[]): RealPoint[] {
  let base: { wage: number; cpi: number } | null = null;
  return wage.flatMap((w) => {
    const c = valueAt(cpi, w.date);
    if (!c) return [];
    base ??= { wage: w.v, cpi: c };
    const nominal = (w.v / base.wage) * 100;
    return [{ ...w, nominal, v: nominal / (c / base.cpi) }];
  });
}

export function sliceYears<T extends DatedPoint>(series: T[], years: number | null): T[] {
  const end = last(series);
  if (years === null || !end) return series;
  const cutoff = monthKey(end.date) - years * 12;
  return series.filter((p) => monthKey(p.date) >= cutoff);
}

export type RaiseCheck = {
  /** How much prices rose since the last raise, in percent. */
  inflation: number;
  /** What the pay is worth in money of the month it was set. */
  worth: number;
  /** What the pay would need to be today to buy the same. */
  needed: number;
  /** Change in what the pay buys, in percent. */
  power: number;
};

export function raiseCheck(net: number, since: string, cpi: DatedPoint[]): RaiseCheck | null {
  const date = parsePeriod(since);
  const now = last(cpi);
  const then = date ? valueAt(cpi, date) : null;
  if (!now || !then) return null;
  const ratio = now.v / then;
  return {
    inflation: (ratio - 1) * 100,
    worth: net / ratio,
    needed: net * ratio,
    power: (1 / ratio - 1) * 100
  };
}
