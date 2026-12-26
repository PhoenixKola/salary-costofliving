export type HomeCost = {
  perM2: number;
  total: number;
  /** Years of the whole take-home pay needed to match the price. */
  years: number;
  /** Square metres one year of take-home pay buys. */
  m2PerYear: number;
  /** Months of take-home pay for a single square metre. */
  monthsPerM2: number;
};

export function homeCost(eurPerM2: number, eurAll: number, size: number, net: number): HomeCost {
  const perM2 = eurPerM2 * eurAll;
  const total = perM2 * size;
  const yearly = net * 12;
  return {
    perM2,
    total,
    years: total / yearly,
    m2PerYear: yearly / perM2,
    monthsPerM2: perM2 / net
  };
}

/** Monthly payment of an annuity loan. `rate` is a yearly percentage. */
export function loanPayment(principal: number, rate: number, years: number): number {
  const months = years * 12;
  const r = rate / 1200;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - (1 + r) ** -months);
}
