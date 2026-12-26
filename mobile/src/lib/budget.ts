import type { BudgetScenario, City, Household, Lifestyle } from "../types";

/** Monthly spend without rent for one adult, at average 2025 prices. */
const BASE: Record<Lifestyle, number> = { Basic: 28000, Normal: 42000, Comfort: 60000 };

const CITY: Record<City, number> = {
  Tirana: 1.15,
  Durres: 1.05,
  Shkoder: 0.95,
  Vlore: 1,
  Other: 0.95
};

const HOUSEHOLD: Record<Household, number> = { 1: 1, 2: 1.55, 3: 1.95, 4: 2.3 };

const SHARES = { food: 0.42, utilities: 0.17, transport: 0.14, other: 0.27 } as const;

export type SpendKey = keyof typeof SHARES;
export type CategoryKey = "rent" | SpendKey;

/** Price level per category, where 1 is the 2025 average. */
export type PriceLevels = Record<SpendKey, number>;
export const FLAT_PRICES: PriceLevels = { food: 1, utilities: 1, transport: 1, other: 1 };

export const HOME_SIZE: Record<Household, number> = { 1: 50, 2: 65, 3: 80, 4: 95 };

export const HOUSING_ID: Record<City, string | null> = {
  Tirana: "tirane",
  Durres: "durres",
  Shkoder: "shkoder",
  Vlore: "vlore",
  Other: null
};

export function calcBudget(s: BudgetScenario, prices: PriceLevels) {
  const base = BASE[s.lifestyle] * CITY[s.city] * HOUSEHOLD[s.household];
  const categories: { key: CategoryKey; amount: number }[] = [
    { key: "rent", amount: s.rent },
    ...(Object.keys(SHARES) as SpendKey[]).map((key) => ({
      key,
      amount: base * SHARES[key] * prices[key]
    }))
  ];
  return { categories, total: categories.reduce((sum, c) => sum + c.amount, 0) };
}
