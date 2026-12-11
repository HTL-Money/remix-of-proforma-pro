import { describe, expect, it } from "vitest";
import { BROKER_CAP, CORR_MAX, CORR_MIN, calculate, defaultState, MIX_PRESETS, type ModelState } from "../engine/proforma";
import {
  activeMixPreset, mergeStoredState, proformaReducer, setBucket, setCorrEnabled, setMixPct, setMixPreset,
  setSplitOverride, syncAvgLoan,
} from "./reducer";

const base = (): ModelState => ({ ...defaultState(), annualVolume: 30_000_000, annualFiles: 100, avgLoanAmount: 300_000 });

describe("setBucket", () => {
  it("clamps comp per channel and leaves other buckets untouched", () => {
    const s = setBucket(base(), "broker_qm", { compPct: 3.5 });
    expect(s.buckets.find(b => b.key === "broker_qm")?.compPct).toBe(BROKER_CAP);
    expect(s.buckets.find(b => b.key === "broker_nonqm")?.compPct).toBe(2.75);
    expect(setBucket(base(), "corr_qm", { compPct: 0.5 }).buckets.find(b => b.key === "corr_qm")?.compPct).toBe(CORR_MIN);
    expect(setBucket(base(), "corr_nonqm", { compPct: 12 }).buckets.find(b => b.key === "corr_nonqm")?.compPct).toBe(CORR_MAX);
  });

  it("passes a non-comp patch straight through", () => {
    const s = setBucket(base(), "corr_qm", { active: false });
    expect(s.buckets.find(b => b.key === "corr_qm")?.active).toBe(false);
  });
});

describe("setSplitOverride", () => {
  it("stores null when the override equals the band the volume already earns", () => {
    const s = base(); // $30M → 85
    expect(calculate(s).derivedTier.loPct).toBe(85);
    expect(setSplitOverride(s, 85).splitOverride).toBeNull();
    expect(setSplitOverride(s, 90).splitOverride).toBe(90);
    expect(setSplitOverride({ ...s, splitOverride: 90 }, null).splitOverride).toBeNull();
  });
});

describe("mix", () => {
  it("presets apply by key and are recognised back", () => {
    const s = setMixPreset(base(), "gov");
    expect(s.loanTypeMix).toEqual(MIX_PRESETS.find(p => p.key === "gov")!.mix);
    expect(activeMixPreset(s.loanTypeMix)).toBe("gov");
    expect(setMixPreset(s, "nope")).toBe(s);
  });

  it("a hand-edited percentage is clamped to 0–100 and reads as custom", () => {
    const s = setMixPct(base(), "fha", 140);
    expect(s.loanTypeMix.fha).toBe(100);
    expect(setMixPct(s, "va", -3).loanTypeMix.va).toBe(0);
    expect(activeMixPreset(s.loanTypeMix)).toBeNull();
  });
});

describe("syncAvgLoan", () => {
  it("returns the same reference when nothing needs to change", () => {
    const s = base();
    expect(syncAvgLoan(s)).toBe(s);
    const pinned = { ...s, avgLoanOverride: true, avgLoanAmount: 1 };
    expect(syncAvgLoan(pinned)).toBe(pinned);
  });
  it("recomputes from volume ÷ files otherwise", () => {
    expect(syncAvgLoan({ ...base(), avgLoanAmount: 1 }).avgLoanAmount).toBe(300_000);
  });
});

describe("mergeStoredState", () => {
  it("falls back to defaults for junk", () => {
    expect(mergeStoredState(null)).toEqual(defaultState());
    expect(mergeStoredState("x")).toEqual(defaultState());
    expect(mergeStoredState([1, 2])).toEqual(defaultState());
  });
  it("fills missing arrays from defaults and keeps everything else", () => {
    const merged = mergeStoredState({ recruitName: "Old Draft", annualVolume: 5, buckets: undefined });
    expect(merged.recruitName).toBe("Old Draft");
    expect(merged.annualVolume).toBe(5);
    expect(merged.buckets).toEqual(defaultState().buckets);
    expect(merged.employees).toEqual([]);
    expect(merged.retrSourced).toBe(false);
  });
});

describe("proformaReducer", () => {
  it("dispatches every action to its pure transition", () => {
    let s = defaultState();
    s = proformaReducer(s, { type: "patch", patch: { annualVolume: 30_000_000, annualFiles: 100 } });
    s = proformaReducer(s, { type: "syncAvgLoan" });
    expect(s.avgLoanAmount).toBe(300_000);
    s = proformaReducer(s, { type: "setCurrentSplit", currentSplit: 2 });
    s = proformaReducer(s, { type: "setCorrEnabled", on: false });
    expect(setCorrEnabled(s, false)).toEqual(s);
    expect(s.buckets.filter(b => b.channel === "Correspondent").every(b => !b.active)).toBe(true);
    s = proformaReducer(s, { type: "addEmployee", employee: { id: "e1", name: "P", role: "Processor", salary: 40_000, salarySource: "HTL", qmBonus: 150, nonQmBonus: 250, bonusSource: "HTL", extraBonus: 0 } });
    s = proformaReducer(s, { type: "updateEmployee", id: "e1", patch: { salary: 45_000 } });
    expect(s.employees[0].salary).toBe(45_000);
    s = proformaReducer(s, { type: "removeEmployee", id: "e1" });
    expect(s.employees).toEqual([]);
    s = proformaReducer(s, { type: "applyRetr", result: { recruitName: "R", nmls: "1", annualVolume: 1_000_000, annualFiles: 4, avgLoanAmount: 250_000, purchaseCount: 4, purchaseVolume: 1_000_000, refiCount: 0, refiVolume: 0, byLoanType: { fha: 1, va: 1, conv: 2, nonqm: 0 }, rawText: "", warnings: [], periodMonths: 6 } });
    expect(s.retrSourced).toBe(true);
    expect(s.productionPeriodMonths).toBe(6);
    expect(proformaReducer(s, { type: "reset" })).toEqual(defaultState());
    const other = defaultState();
    expect(proformaReducer(s, { type: "replace", state: other })).toBe(other);
  });
});
