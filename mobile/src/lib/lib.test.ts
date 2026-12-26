import assert from "node:assert/strict";
import test from "node:test";
import { calcBudget, FLAT_PRICES } from "./budget.ts";
import { homeCost, loanPayment } from "./housing.ts";
import { raiseCheck, realWageSeries, sliceYears, toDated, yoyNow } from "./stats.ts";
import { bandTrap, grossFromNet, payslip } from "./tax.ts";

const near = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);

test("payslips match published 2026 examples", () => {
  near(payslip(50000).net, 44400);
  near(payslip(100000).tax, 9100);
  near(payslip(100000).net, 79700);
  near(payslip(100000).employerCost, 116700);
  near(payslip(200000).tax, 22100);
  near(payslip(220000).tax, 26700);
  near(payslip(220000).social, 186416 * 0.095);
});

test("grossFromNet is the lowest gross reaching the target", () => {
  for (const net of [1, 30000, 44400, 44401, 49900, 50030, 50031, 79700, 171850, 900000]) {
    const gross = grossFromNet(net);
    assert.ok(payslip(gross).net >= net, `net ${net}`);
    for (const lower of [gross - 1, gross - 500]) {
      if (lower > 0) assert.ok(payslip(lower).net < net, `net ${net} reachable at ${lower}`);
    }
  }
  assert.equal(grossFromNet(79700), 100000);
  assert.equal(grossFromNet(0), 0);
});

test("band traps are found only where take-home really drops", () => {
  assert.equal(bandTrap(50000), null);
  assert.equal(bandTrap(100000), null);
  const trap = bandTrap(50500);
  assert.equal(trap?.edge, 50000);
  assert.ok(trap && trap.loss > 0 && payslip(trap.escape).net >= 44400);
  assert.equal(bandTrap(60200)?.edge, 60000);
});

test("periods sort by date and bad rows are dropped", () => {
  const pts = toDated([{ t: "I/24", v: 3 }, { t: "IV/23", v: 2 }, { t: "??", v: 9 }, { t: "II/24", v: NaN }]);
  assert.deepEqual(pts.map((p) => p.t), ["IV/23", "I/24"]);
});

test("year-over-year needs the same period last year", () => {
  assert.equal(yoyNow(toDated([{ t: "01-24", v: 100 }, { t: "02-25", v: 110 }])), null);
  near(yoyNow(toDated([{ t: "01-24", v: 100 }, { t: "01-25", v: 110 }]))!, 10);
});

test("real wage stays flat when pay and prices grow together", () => {
  const wage = toDated([{ t: "I/24", v: 100 }, { t: "I/25", v: 120 }]);
  const cpi = toDated([{ t: "03-24", v: 50 }, { t: "03-25", v: 60 }]);
  const real = realWageSeries(wage, cpi);
  near(real[1].v, 100);
  near(real[1].nominal, 120);
});

test("slicing counts back from the last point", () => {
  const s = toDated([{ t: "12-23", v: 1 }, { t: "01-24", v: 1 }, { t: "01-25", v: 1 }]);
  assert.deepEqual(sliceYears(s, 1).map((p) => p.t), ["01-24", "01-25"]);
});

test("raise check", () => {
  const cpi = toDated([{ t: "01-24", v: 100 }, { t: "01-26", v: 125 }]);
  const r = raiseCheck(1000, "06-24", cpi)!;
  near(r.inflation, 25);
  near(r.worth, 800);
  near(r.needed, 1250);
  near(r.power, -20);
  assert.equal(raiseCheck(1000, "01-20", cpi), null);
});

test("budget moves with category prices", () => {
  const s = { city: "Vlore", lifestyle: "Normal", household: 1, rent: 10000 } as const;
  near(calcBudget(s, FLAT_PRICES).total, 52000);
  near(calcBudget(s, { ...FLAT_PRICES, food: 1.1 }).total, 52000 + 42000 * 0.42 * 0.1);
});

test("home cost and loan", () => {
  const h = homeCost(1000, 100, 60, 50000);
  near(h.total, 6000000);
  near(h.years, 10);
  near(h.m2PerYear, 6);
  near(h.monthsPerM2, 2);
  near(loanPayment(100000, 6, 30), 599.55);
  near(loanPayment(1200, 0, 1), 100);
});
