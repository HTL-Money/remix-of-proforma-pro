import { describe, expect, it } from "vitest";
import {
  BROKER_CAP, CORR_MAX, CORR_MIN, calculate, calculateBrokerOnly, defaultState, MIX_PRESETS, type ModelState,
} from "../engine/proforma";
import type { StoredRetrReport } from "../retr/lookup";
import type { RetrParseResult } from "../retr/parseText";
import { clampComp } from "./clampComp";
import { deriveAvgLoan } from "./deriveAvgLoan";
import { allocateMix, effectiveMixPct, mixTotal } from "./allocateMix";
import { corrUplift, corrUpliftFor, isCorrActive } from "./corrUplift";
import { resumeOrOverwrite } from "./resumeOrOverwrite";

describe("clampComp", () => {
  it("caps broker comp at the regulatory maximum and says so", () => {
    expect(clampComp("Broker", 3.1)).toEqual({ compPct: BROKER_CAP, clamped: "broker-cap" });
    expect(clampComp("Broker", BROKER_CAP)).toEqual({ compPct: BROKER_CAP, clamped: null });
    expect(clampComp("Broker", 1.5)).toEqual({ compPct: 1.5, clamped: null });
  });

  it("keeps correspondent comp inside the published band", () => {
    expect(clampComp("Correspondent", 1.0)).toEqual({ compPct: CORR_MIN, clamped: "corr-min" });
    expect(clampComp("Correspondent", 9.0)).toEqual({ compPct: CORR_MAX, clamped: "corr-max" });
    expect(clampComp("Correspondent", 3.25)).toEqual({ compPct: 3.25, clamped: null });
    expect(clampComp("Correspondent", CORR_MIN)).toEqual({ compPct: CORR_MIN, clamped: null });
    expect(clampComp("Correspondent", CORR_MAX)).toEqual({ compPct: CORR_MAX, clamped: null });
  });
});

describe("deriveAvgLoan", () => {
  const base = { avgLoanOverride: false, annualFiles: 40, annualVolume: 12_000_000, avgLoanAmount: 0 };

  it("follows volume ÷ files", () => expect(deriveAvgLoan(base)).toBe(300_000));
  it("leaves a pinned (override) value alone", () => expect(deriveAvgLoan({ ...base, avgLoanOverride: true })).toBeNull());
  it("has nothing to say without files", () => expect(deriveAvgLoan({ ...base, annualFiles: 0 })).toBeNull());
  it("ignores float noise inside the half-dollar dead band", () => {
    expect(deriveAvgLoan({ ...base, avgLoanAmount: 300_000.4 })).toBeNull();
    expect(deriveAvgLoan({ ...base, avgLoanAmount: 299_999.6 })).toBeNull();
    expect(deriveAvgLoan({ ...base, avgLoanAmount: 299_999.4 })).toBe(300_000);
  });
});

describe("allocateMix", () => {
  const balanced = MIX_PRESETS[0].mix; // 20/15/55/10

  it("rounds the first three types and gives Non-QM the remainder so counts always foot", () => {
    expect(allocateMix(37, balanced)).toEqual({ fha: 7, va: 6, conv: 20, nonqm: 4 });
    const c = allocateMix(37, balanced);
    expect(c.fha + c.va + c.conv + c.nonqm).toBe(37);
  });

  it("never goes negative when rounding overshoots the total", () => {
    const c = allocateMix(1, { fha: 50, va: 50, conv: 50, nonqm: 0 });
    expect(c).toEqual({ fha: 1, va: 1, conv: 1, nonqm: 0 });
  });

  it("treats a fractional, negative or missing file count as a whole number ≥ 0", () => {
    expect(allocateMix(36.6, balanced)).toEqual(allocateMix(37, balanced));
    expect(allocateMix(-5, balanced)).toEqual({ fha: 0, va: 0, conv: 0, nonqm: 0 });
    expect(allocateMix(Number.NaN, balanced)).toEqual({ fha: 0, va: 0, conv: 0, nonqm: 0 });
  });

  it.each([1, 7, 37, 100, 1234])("agrees with the engine's bucket routing at %i files", n => {
    const s = { ...defaultState(), annualFiles: n, annualVolume: n * 300_000, loanTypeMix: { ...balanced } };
    const counts = allocateMix(n, balanced);
    const files = Object.fromEntries(calculate(s).buckets.map(b => [b.bucket.key, b.bucket.fileCount]));
    expect(files.broker_qm ?? 0).toBe(counts.fha);                 // FHA stays broker
    expect(files.corr_qm ?? 0).toBe(counts.va + counts.conv);      // VA + Conv → correspondent (active by default)
    expect(files.corr_nonqm ?? 0).toBe(counts.nonqm);              // Non-QM → correspondent Non-QM
  });

  it("mixTotal and effectiveMixPct", () => {
    expect(mixTotal(balanced)).toBe(100);
    expect(mixTotal({ fha: 20, va: 15, conv: 50, nonqm: 10 })).toBe(95);
    expect(effectiveMixPct(0, balanced, "fha")).toBe(20);          // no files yet: the entered figure
    expect(effectiveMixPct(37, balanced, "fha")).toBeCloseTo((7 / 37) * 100, 10);
  });
});

describe("corrUplift", () => {
  const s: ModelState = { ...defaultState(), annualVolume: 30_000_000, annualFiles: 100 };

  it("is the final-comp difference between the full model and broker-only", () => {
    const full = calculate(s), broker = calculateBrokerOnly(s);
    expect(corrUplift(full, broker)).toBe(full.finalLoNetComp - broker.finalLoNetComp);
    expect(corrUpliftFor(s)).toBe(corrUplift(full, broker));
    expect(corrUpliftFor(s)).toBeGreaterThan(0);
  });

  it("isCorrActive reads the correspondent buckets", () => {
    expect(isCorrActive(s)).toBe(true);
    const off = { ...s, buckets: s.buckets.map(b => b.channel === "Correspondent" ? { ...b, active: false } : b) };
    expect(isCorrActive(off)).toBe(false);
    expect(corrUpliftFor(off)).toBe(0);
  });
});

describe("resumeOrOverwrite", () => {
  const parsed: RetrParseResult = {
    recruitName: "Jane Roe", nmls: "445566", annualVolume: 24_000_000, annualFiles: 80, avgLoanAmount: 300_000,
    purchaseCount: 60, purchaseVolume: 18_000_000, refiCount: 20, refiVolume: 6_000_000,
    byLoanType: { fha: 20, va: 10, conv: 50, nonqm: 0 }, rawText: "", warnings: [], periodMonths: 12,
  };
  const report: StoredRetrReport = { nmls: "445566", loName: "Jane Roe", parsed, pdfUrl: null, updatedAt: "2026-01-01T00:00:00Z" };
  const draft: ModelState = { ...defaultState(), nmls: "NMLS #445-566", recruitName: "J. Roe (edited)", annualVolume: 5_000_000, annualFiles: 10, currentSplit: 1.25 };

  it("resumes a draft for the same LO, keeping edits and taking the fresher BPS", () => {
    const out = resumeOrOverwrite(draft, { nmls: "445566", report, currentSplit: 2 });
    expect(out.action).toBe("resume");
    expect(out.state.recruitName).toBe("J. Roe (edited)");
    expect(out.state.annualVolume).toBe(5_000_000);
    expect(out.state.currentSplit).toBe(2);
  });

  it("resuming with no BPS at the gate returns the draft untouched (same reference)", () => {
    const out = resumeOrOverwrite(draft, { nmls: "445566", report: null, currentSplit: null });
    expect(out.action).toBe("resume");
    expect(out.state).toBe(draft);
  });

  it("a draft with no production is not worth resuming — the report wins", () => {
    const empty = { ...draft, annualVolume: 0 };
    const out = resumeOrOverwrite(empty, { nmls: "445566", report, currentSplit: null });
    expect(out.action).toBe("apply");
  });

  it("applies a report onto a clean state, locked as RETR-sourced, with the BPS on top", () => {
    const out = resumeOrOverwrite({ ...draft, nmls: "999" }, { nmls: "445566", report, currentSplit: 1.75 });
    expect(out.action).toBe("apply");
    expect(out.state.nmls).toBe("445566");
    expect(out.state.recruitName).toBe("Jane Roe");
    expect(out.state.annualVolume).toBe(24_000_000);
    expect(out.state.retrSourced).toBe(true);
    expect(out.state.currentSplit).toBe(1.75);
    expect(out.state.employees).toEqual([]); // nothing from the other LO's draft leaks in
  });

  it("hands over a blank, editable calculator when nothing is on file", () => {
    const out = resumeOrOverwrite(null, { nmls: "445566", report: null, currentSplit: null });
    expect(out.action).toBe("blank");
    expect(out.state).toEqual({ ...defaultState(), nmls: "445566", currentSplit: null });
    expect(out.state.retrSourced).toBe(false);
    const withBps = resumeOrOverwrite(null, { nmls: "445566", report: null, currentSplit: 2.5 });
    expect(withBps.state.currentSplit).toBe(2.5);
  });
});
