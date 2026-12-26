import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { copy, type Copy } from "../lib/i18n";
import { createFormat, type Format } from "../lib/format";
import type { BudgetScenario, Language, Profile, SavedScenario, ThemeMode } from "../types";

const KEYS = {
  lang: "salary_costofliving_lang_v1",
  themeMode: "salary_costofliving_theme_v1",
  profile: "salary_costofliving_profile_v1",
  budget: "salary_costofliving_budget_v2",
  scenarios: "salary_costofliving_scenarios_v1",
  onboarded: "salary_costofliving_onboarding_v1"
} as const;

type Stored = {
  lang: Language;
  themeMode: ThemeMode;
  profile: Profile | null;
  budget: BudgetScenario;
  scenarios: SavedScenario[];
  onboarded: boolean;
};

const DEFAULTS: Stored = {
  lang: "sq",
  themeMode: "system",
  profile: null,
  budget: { city: "Tirana", lifestyle: "Normal", household: 1, rent: 45000, earners: 1 },
  scenarios: [],
  onboarded: false
};

type Settings = Stored & {
  ready: boolean;
  t: Copy;
  f: Format;
  update: (patch: Partial<Stored>) => void;
  /** Forgets everything the user entered, keeping language and theme. */
  clearPersonal: () => void;
};

const SettingsContext = React.createContext<Settings | null>(null);

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function readStored(): Promise<Stored> {
  const raw = new Map(await AsyncStorage.multiGet(Object.values(KEYS)));
  const get = (key: keyof typeof KEYS) => raw.get(KEYS[key]) ?? null;
  const lang = get("lang");
  const mode = get("themeMode");
  return {
    lang: lang === "en" || lang === "sq" ? lang : DEFAULTS.lang,
    themeMode: mode === "light" || mode === "dark" ? mode : "system",
    profile: parseJson(get("profile"), DEFAULTS.profile),
    budget: { ...DEFAULTS.budget, ...parseJson<Partial<BudgetScenario>>(get("budget"), {}) },
    scenarios: parseJson(get("scenarios"), DEFAULTS.scenarios),
    onboarded: get("onboarded") === "done"
  };
}

function serialize(key: keyof typeof KEYS, value: Stored[keyof Stored]): string {
  if (key === "onboarded") return value ? "done" : "";
  return typeof value === "string" ? value : JSON.stringify(value);
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [stored, setStored] = React.useState(DEFAULTS);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    readStored()
      .then(setStored)
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const update = React.useCallback((patch: Partial<Stored>) => {
    setStored((prev) => ({ ...prev, ...patch }));
    const pairs = (Object.keys(patch) as (keyof typeof KEYS)[]).map(
      (key): [string, string] => [KEYS[key], serialize(key, patch[key] as Stored[keyof Stored])]
    );
    AsyncStorage.multiSet(pairs).catch(() => {});
  }, []);

  const clearPersonal = React.useCallback(() => {
    setStored((prev) => ({ ...prev, profile: null, budget: DEFAULTS.budget, scenarios: [] }));
    AsyncStorage.multiRemove([KEYS.profile, KEYS.budget, KEYS.scenarios]).catch(() => {});
  }, []);

  const value = React.useMemo(
    () => ({
      ...stored,
      ready,
      t: copy[stored.lang],
      f: createFormat(stored.lang),
      update,
      clearPersonal
    }),
    [stored, ready, update, clearPersonal]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Settings {
  const value = React.useContext(SettingsContext);
  if (!value) throw new Error("useSettings needs a SettingsProvider");
  return value;
}
