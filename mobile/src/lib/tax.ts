// Albanian payroll rules for 2026. Sources: PwC Worldwide Tax Summaries
// (income tax bands) and Deloitte Albania Highlights 2026 (contributions).
export const PAYROLL_YEAR = 2026;
const SOCIAL_CAP = 186416;
const SOCIAL_EMPLOYEE = 0.095;
const SOCIAL_EMPLOYER = 0.15;
const HEALTH = 0.017;

export type Payslip = {
  gross: number;
  social: number;
  health: number;
  tax: number;
  net: number;
  employerCost: number;
};

/** The tax-free part shrinks as gross pay crosses 50,000 and 60,000. */
function incomeTax(gross: number): number {
  if (gross <= 50000) return 0;
  if (gross <= 60000) return (gross - 35000) * 0.13;
  if (gross <= 200000) return (gross - 30000) * 0.13;
  return 22100 + (gross - 200000) * 0.23;
}

export function payslip(gross: number): Payslip {
  const base = Math.min(gross, SOCIAL_CAP);
  const social = base * SOCIAL_EMPLOYEE;
  const health = gross * HEALTH;
  const tax = incomeTax(gross);
  return {
    gross,
    social,
    health,
    tax,
    net: gross - social - health - tax,
    employerCost: gross + base * SOCIAL_EMPLOYER + gross * HEALTH
  };
}

/** Lowest whole gross salary that pays at least `net`. */
export function grossFromNet(net: number): number {
  if (net <= 0) return 0;
  // Net pay drops just above 50,000 and 60,000, so each stretch is searched alone.
  const stretches = [
    [0, 50000],
    [50001, 60000],
    [60001, Math.max(60001, net * 2)]
  ];
  for (const [from, to] of stretches) {
    if (payslip(to).net < net) continue;
    let lo = from;
    let hi = Math.ceil(to);
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (payslip(mid).net >= net) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  }
  return Math.ceil(net * 2);
}

/** Set when gross sits just past a band edge and takes home less than at the edge. */
export function bandTrap(gross: number): { edge: number; loss: number; escape: number } | null {
  for (const edge of [50000, 60000]) {
    if (gross <= edge) continue;
    const edgeNet = payslip(edge).net;
    const loss = edgeNet - payslip(gross).net;
    if (loss <= 0) continue;
    let escape = gross;
    while (payslip(escape).net < edgeNet) escape += 50;
    return { edge, loss, escape };
  }
  return null;
}
