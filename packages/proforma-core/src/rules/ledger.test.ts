import { describe, expect, it } from "vitest";
import { calculate, defaultState, type ModelState } from "../engine/proforma";
import { buildLedger, effectiveBps } from "./ledger";
import { employeeAnnualCost, newEmployee } from "./employees";

const withProduction = (over: Partial<ModelState> = {}): ModelState => ({
  ...defaultState(),
  annualVolume: 48_000_000,
  annualFiles: 160,
  avgLoanAmount: 300_000,
  currentSplit: 2.0,
  ...over,
});

describe("buildLedger", () => {
  it("has the five rows in order, today and htl net, difference bold on the money rows", () => {
    const s = withProduction();
    const c = calculate(s);
    const l = buildLedger(s, c);
    expect(l.rows.map(r => r.key)).toEqual(["volume", "bps", "monthly", "annual", "units"]);
    expect(l.hasComparison).toBe(true);
    const annual = l.rows.find(r => r.key === "annual")!;
    expect(annual.today).toBe(c.currentPlatformAnnual);
    expect(annual.htl).toBe(c.finalLoNetComp);
    expect(annual.diff).toBeCloseTo(c.diffAnnual!, 6);
    expect(l.gainAnnual).toBe(c.diffAnnual);
    expect(l.gainMonthly).toBe(c.diffMonthly);
  });

  it("volume and units are the same on both sides and carry no difference", () => {
    const s = withProduction();
    const l = buildLedger(s, calculate(s));
    const vol = l.rows.find(r => r.key === "volume")!;
    const units = l.rows.find(r => r.key === "units")!;
    expect(vol).toMatchObject({ today: 48_000_000, htl: 48_000_000, diff: null, format: "usd" });
    expect(units).toMatchObject({ today: 160, htl: 160, diff: null, format: "count" });
  });

  it("the BPS row is net comp per dollar on both sides, so without a team it equals the entered BPS", () => {
    const s = withProduction({ currentSplit: 2.0 });
    const c = calculate(s);
    const bps = buildLedger(s, c).rows.find(r => r.key === "bps")!;
    expect(bps.today).toBeCloseTo(200, 6);
    expect(bps.htl).toBeCloseTo(effectiveBps(c.finalLoNetComp, 48_000_000), 6);
    expect(bps.diff).toBeCloseTo(bps.htl - 200, 6);
  });

  it("a broker-paid team lowers today's effective BPS below the entered figure", () => {
    const s = withProduction({
      employees: [{ id: "a", ...newEmployee("Loan Officer Assistant"), salary: 60_000 }],
    });
    const bps = buildLedger(s, calculate(s)).rows.find(r => r.key === "bps")!;
    expect(bps.today).toBeLessThan(200);
  });

  it("without a current comp there is no today column and no difference anywhere", () => {
    const s = withProduction({ currentSplit: null });
    const l = buildLedger(s, calculate(s));
    expect(l.hasComparison).toBe(false);
    expect(l.gainAnnual).toBeNull();
    for (const r of l.rows) {
      expect(r.today).toBeNull();
      expect(r.diff).toBeNull();
    }
    expect(l.rows.find(r => r.key === "annual")!.htl).toBeGreaterThan(0);
  });

  it("labels the period honestly when the production is not a full year", () => {
    const s = withProduction({ productionPeriodMonths: 6 });
    const l = buildLedger(s, calculate(s));
    expect(l.periodMonths).toBe(6);
    expect(l.rows.find(r => r.key === "annual")!.label).toBe("Previous Six Months net comp");
    expect(l.rows.find(r => r.key === "volume")!.label).toBe("Previous Six Months volume");
  });

  it("effectiveBps never divides by zero", () => {
    expect(effectiveBps(1000, 0)).toBe(0);
    expect(effectiveBps(96_000, 4_800_000)).toBeCloseTo(200, 9);
  });
});

describe("newEmployee / employeeAnnualCost", () => {
  it("a processor starts on the HTL-paid defaults, an assistant on the broker-paid per-file bonus", () => {
    expect(newEmployee("Processor")).toMatchObject({ role: "Processor", salarySource: "HTL", bonusSource: "HTL" });
    expect(newEmployee("Processor").salary).toBeGreaterThan(0);
    expect(newEmployee("Loan Officer Assistant")).toMatchObject({ salary: 0, salarySource: "Broker", extraBonus: 300 });
    expect(newEmployee("Loan Partner").extraBonus).toBe(350);
  });

  it("costs a processor by QM/Non-QM file bonuses and anyone else by the flat per-file bonus", () => {
    const s = withProduction();
    const c = calculate(s);
    const files = c.totals.qmFiles + c.totals.nonQmFiles;
    expect(files).toBe(160);
    const proc = employeeAnnualCost({ role: "Processor", salary: 50_000, qmBonus: 100, nonQmBonus: 150, extraBonus: 0 }, c);
    expect(proc.bonuses).toBe(c.totals.qmFiles * 100 + c.totals.nonQmFiles * 150);
    expect(proc.total).toBe(50_000 + proc.bonuses);
    const loa = employeeAnnualCost({ role: "Loan Officer Assistant", salary: 40_000, qmBonus: 0, nonQmBonus: 0, extraBonus: 300 }, c);
    expect(loa).toEqual({ salary: 40_000, bonuses: 300 * 160, total: 40_000 + 300 * 160 });
  });
});
