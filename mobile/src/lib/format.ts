import type { Language } from "../types";

const NBSP = "\u00A0";
const MINUS = "\u2212";
const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  sq: ["Jan", "Shk", "Mar", "Pri", "Maj", "Qer", "Kor", "Gus", "Sht", "Tet", "Nën", "Dhj"]
};
const QUARTER: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4 };

export function createFormat(lang: Language) {
  const months = MONTHS[lang];

  const fixed = (n: number, digits: number) => {
    const s = Math.abs(n).toFixed(digits);
    const sign = n < 0 && Number(s) !== 0 ? MINUS : "";
    return sign + (lang === "sq" ? s.replace(".", ",") : s);
  };
  const int = (n: number) => {
    const s = String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
    return Math.round(n) < 0 ? MINUS + s : s;
  };
  const unit = lang === "sq" ? "lekë" : "ALL";

  return {
    months,
    int,
    fixed,
    unit,
    money: (n: number) => `${int(n)}${NBSP}${unit}`,
    /** Millions with one decimal, for home prices. */
    millions: (n: number) => `${fixed(n / 1e6, 1)}${NBSP}${lang === "sq" ? "mln lekë" : "M ALL"}`,
    euro: (n: number) => `€${int(n)}`,
    pct: (n: number, digits = 1) => `${fixed(n, digits)}%`,
    signedPct: (n: number, digits = 1) => {
      const s = fixed(n, digits);
      return `${n > 0 && Number(n.toFixed(digits)) !== 0 ? "+" : ""}${s}%`;
    },
    /** "03-24" -> "Mar 2024"; "III/23" -> "Q3 2023", or "T3 2023" in Albanian. */
    period: (t: string) => {
      const m = t.match(/^(\d{2})-(\d{2})$/);
      if (m) return `${months[Number(m[1]) - 1]} 20${m[2]}`;
      const q = t.match(/^(I{1,3}|IV)\/(\d{2})$/);
      if (q) return `${lang === "sq" ? "T" : "Q"}${QUARTER[q[1]]} 20${q[2]}`;
      return t;
    },
    /** "2026-12-16" -> "16 Dec 2026" */
    day: (iso: string) => {
      const [y, m, d] = iso.split("-").map(Number);
      return `${d} ${months[m - 1]} ${y}`;
    }
  };
}

export type Format = ReturnType<typeof createFormat>;
