export type Point = { t: string; v: number };

export type Series = {
  id: string;
  freq: "monthly" | "quarterly";
  unit: string;
  points: Point[];
};

export type HousingPlace = {
  id: string;
  name: string;
  /** Median asking price, EUR per m². */
  sale: number;
  /** Median asking rent, EUR per m² per month. */
  rent: number | null;
  /** Sale listings behind the median. */
  n: number;
};

export type Housing = {
  source: string;
  url: string;
  license: string;
  asOf: string;
  eurAll: number;
  cities: HousingPlace[];
  zones: HousingPlace[];
};

export type Payload = {
  generatedAt: string;
  series: Series[];
  housing?: Housing | null;
};

export type Language = "en" | "sq";
export type ThemeMode = "system" | "light" | "dark";

export type City = "Tirana" | "Durres" | "Shkoder" | "Vlore" | "Other";
export type Lifestyle = "Basic" | "Normal" | "Comfort";
export type Household = 1 | 2 | 3 | 4;

export type BudgetScenario = {
  city: City;
  lifestyle: Lifestyle;
  household: Household;
  rent: number;
  earners?: 1 | 2;
};

export type SavedScenario = BudgetScenario & { id: string; total: number };

/** Gross monthly salary and the month ("MM-YY") it was last raised. */
export type Profile = { gross: number; since: string };

export type DatedPoint = Point & { date: Date };
