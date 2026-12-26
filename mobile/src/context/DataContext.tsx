import React from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { DatedPoint, Housing, Payload } from "../types";
import { getSeries, last, realWageSeries, yoyNow, yoySeries, type RealPoint } from "../lib/stats";
import type { PriceLevels } from "../lib/budget";

const CACHE_KEY = "salary_costofliving_latest_v3";
const DATA_URL =
  "https://raw.githubusercontent.com/PhoenixKola/salary-costofliving/main/data/latest.json";
const STALE_AFTER_MS = 6 * 60 * 60 * 1000;
const TIMEOUT_MS = 15000;

export type Division = { code: string; index: DatedPoint[]; yoy: number | null };

export type Economy = {
  cpi: DatedPoint[];
  inflation: DatedPoint[];
  inflationNow: DatedPoint | null;
  wage: DatedPoint[];
  wageYoy: number | null;
  real: RealPoint[];
  realYoy: number | null;
  /** Latest gross monthly figures. Null when INSTAT does not publish one. */
  gross: Record<"average" | "median" | "minimum" | "public" | "private", number | null>;
  divisions: Division[];
  priceLevels: PriceLevels;
  housing: Housing | null;
};

function derive(payload: Payload): Economy {
  const cpi = getSeries(payload, "CPI_TOTAL_INDEX");
  const wage = getSeries(payload, "WAGE_AVG_GROSS_ALL");
  const inflation = yoySeries(cpi);
  const real = realWageSeries(wage, cpi);
  const latest = (id: string) => last(getSeries(payload, id))?.v ?? null;

  const divisions = Array.from({ length: 13 }, (_, i) => String(i + 1).padStart(2, "0"))
    .map((code) => {
      const index = getSeries(payload, `CPI_DIV_${code}`);
      return { code, index, yoy: yoyNow(index) };
    })
    .filter((d) => d.index.length > 0);

  // Division indexes use 2025 = 100, the same base as the budget model.
  const level = (code: string) => {
    const v = last(divisions.find((d) => d.code === code)?.index ?? [])?.v;
    return v ? v / 100 : 1;
  };
  const total = divisions.length ? (last(cpi)?.v ?? 100) / 100 : 1;

  return {
    cpi,
    inflation,
    inflationNow: last(inflation),
    wage,
    wageYoy: yoyNow(wage),
    real,
    realYoy: yoyNow(real),
    gross: {
      average: last(wage)?.v ?? null,
      median: latest("WAGE_MEDIAN_GROSS_ALL"),
      minimum: latest("WAGE_MIN_GROSS_ALL"),
      public: latest("WAGE_PUBLIC_GROSS_ALL"),
      private: latest("WAGE_PRIVATE_GROSS_ALL")
    },
    divisions,
    priceLevels: { food: level("01"), utilities: level("04"), transport: level("07"), other: total },
    housing: payload.housing ?? null
  };
}

type DataState = {
  eco: Economy | null;
  failed: boolean;
  offline: boolean;
  refreshing: boolean;
  refresh: () => Promise<void>;
};

const DataContext = React.createContext<DataState | null>(null);

function isPayload(x: unknown): x is Payload {
  const series = (x as Payload | null)?.series;
  return Array.isArray(series) && series.some((s) => s.id === "CPI_TOTAL_INDEX" && s.points?.length > 0);
}

async function fetchPayload(): Promise<Payload> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json: unknown = await res.json();
    if (!isPayload(json)) throw new Error("unexpected data format");
    return json;
  } finally {
    clearTimeout(timer);
  }
}

async function readCache(): Promise<Payload | null> {
  try {
    const json: unknown = JSON.parse((await AsyncStorage.getItem(CACHE_KEY)) ?? "null");
    return isPayload(json) ? json : null;
  } catch {
    return null;
  }
}

/** Shows cached figures at once, then replaces them with fresh ones. */
export function DataProvider({ children }: { children: React.ReactNode }) {
  const [payload, setPayload] = React.useState<Payload | null>(null);
  const [status, setStatus] = React.useState<"loading" | "ok" | "failed">("loading");
  const [refreshing, setRefreshing] = React.useState(false);
  const fetchedAt = React.useRef(0);

  const load = React.useCallback(async () => {
    try {
      const fresh = await fetchPayload();
      fetchedAt.current = Date.now();
      setPayload(fresh);
      setStatus("ok");
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify(fresh)).catch(() => {});
    } catch {
      setStatus("failed");
    }
  }, []);

  React.useEffect(() => {
    readCache().then((cached) => {
      if (cached) setPayload((current) => current ?? cached);
      load();
    });
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && fetchedAt.current && Date.now() - fetchedAt.current > STALE_AFTER_MS) load();
    });
    return () => sub.remove();
  }, [load]);

  const refresh = React.useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const eco = React.useMemo(() => (payload ? derive(payload) : null), [payload]);
  const value = React.useMemo(
    () => ({
      eco,
      failed: status === "failed" && !eco,
      offline: status === "failed" && eco !== null,
      refreshing,
      refresh
    }),
    [eco, status, refreshing, refresh]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataState {
  const value = React.useContext(DataContext);
  if (!value) throw new Error("useData needs a DataProvider");
  return value;
}
