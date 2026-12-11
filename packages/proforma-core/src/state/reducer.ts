// Every way the model changes, as pure functions over ModelState, plus a
// reducer that dispatches to them. The React page (and later the headless
// hook) is a thin view over these: no business rule lives in a component.

import {
  calculate, defaultState, MIX_PRESETS,
  type Bucket, type ChannelKey, type Employee, type LoanTypeMix, type ModelState,
} from "../engine/proforma";
import { clampComp } from "../rules/clampComp";
import { deriveAvgLoan } from "../rules/deriveAvgLoan";
import { applyRetrResult } from "../retr/apply";
import type { RetrParseResult } from "../retr/parseText";

/** Fields a form may set directly, without a rule in between. */
export type PlainField = "recruitName" | "nmls" | "annualVolume" | "annualFiles" | "avgLoanAmount" | "avgLoanOverride";

export const patchState = (s: ModelState, patch: Partial<Pick<ModelState, PlainField>>): ModelState =>
  ({ ...s, ...patch });

export const setCurrentSplit = (s: ModelState, currentSplit: number | null): ModelState =>
  ({ ...s, currentSplit });

/** An admin override equal to the band the volume already earns is no
 *  override at all — store null so /submissions doesn't flag it. */
export const setSplitOverride = (s: ModelState, loPct: number | null): ModelState => {
  if (loPct == null) return { ...s, splitOverride: null };
  const derived = calculate(s).derivedTier.loPct;
  return { ...s, splitOverride: loPct === derived ? null : loPct };
};

export const setBucket = (s: ModelState, key: ChannelKey, patch: Partial<Bucket>): ModelState => ({
  ...s,
  buckets: s.buckets.map(b => {
    if (b.key !== key) return b;
    const next = { ...b, ...patch };
    if (patch.compPct !== undefined) next.compPct = clampComp(b.channel, patch.compPct).compPct;
    return next;
  }),
});

export const setCorrEnabled = (s: ModelState, on: boolean): ModelState => ({
  ...s,
  buckets: s.buckets.map(b => b.channel === "Correspondent" ? { ...b, active: on } : b),
});

export const setMixPreset = (s: ModelState, presetKey: string): ModelState => {
  const preset = MIX_PRESETS.find(p => p.key === presetKey);
  return preset ? { ...s, loanTypeMix: { ...preset.mix } } : s;
};

/** The preset whose mix matches the state exactly, or null for a custom mix. */
export const activeMixPreset = (mix: LoanTypeMix): string | null =>
  MIX_PRESETS.find(p => (["fha", "va", "conv", "nonqm"] as const).every(k => p.mix[k] === mix[k]))?.key ?? null;

export const setMixPct = (s: ModelState, key: keyof LoanTypeMix, pct: number): ModelState => ({
  ...s,
  loanTypeMix: { ...s.loanTypeMix, [key]: Math.max(0, Math.min(100, pct || 0)) },
});

export const addEmployee = (s: ModelState, employee: Employee): ModelState =>
  ({ ...s, employees: [...s.employees, employee] });

export const updateEmployee = (s: ModelState, id: string, patch: Partial<Employee>): ModelState =>
  ({ ...s, employees: s.employees.map(e => e.id === id ? { ...e, ...patch } : e) });

export const removeEmployee = (s: ModelState, id: string): ModelState =>
  ({ ...s, employees: s.employees.filter(e => e.id !== id) });

/** Keep avgLoanAmount in step with volume ÷ files. Returns the same reference
 *  when nothing changes, so an effect can dispatch it freely. */
export const syncAvgLoan = (s: ModelState): ModelState => {
  const v = deriveAvgLoan(s);
  return v == null ? s : { ...s, avgLoanAmount: v };
};

/**
 * Rebuild a ModelState from whatever a stored draft holds (localStorage,
 * cloud save). Unknown or missing fields fall back to defaults; the two
 * arrays are guarded because a draft from an older version may lack them.
 * Anything that isn't an object yields a fresh default state.
 */
export const mergeStoredState = (parsed: unknown): ModelState => {
  const def = defaultState();
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return def;
  const p = parsed as Partial<ModelState>;
  return {
    ...def,
    ...p,
    buckets: Array.isArray(p.buckets) ? p.buckets : def.buckets,
    employees: Array.isArray(p.employees) ? p.employees : def.employees,
  };
};

export type ProFormaAction =
  | { type: "replace"; state: ModelState }
  | { type: "reset" }
  | { type: "patch"; patch: Partial<Pick<ModelState, PlainField>> }
  | { type: "setCurrentSplit"; currentSplit: number | null }
  | { type: "setSplitOverride"; loPct: number | null }
  | { type: "setBucket"; key: ChannelKey; patch: Partial<Bucket> }
  | { type: "setCorrEnabled"; on: boolean }
  | { type: "setMixPreset"; key: string }
  | { type: "setMixPct"; key: keyof LoanTypeMix; pct: number }
  | { type: "addEmployee"; employee: Employee }
  | { type: "updateEmployee"; id: string; patch: Partial<Employee> }
  | { type: "removeEmployee"; id: string }
  | { type: "applyRetr"; result: RetrParseResult }
  | { type: "syncAvgLoan" };

export const proformaReducer = (s: ModelState, a: ProFormaAction): ModelState => {
  switch (a.type) {
    case "replace": return a.state;
    case "reset": return defaultState();
    case "patch": return patchState(s, a.patch);
    case "setCurrentSplit": return setCurrentSplit(s, a.currentSplit);
    case "setSplitOverride": return setSplitOverride(s, a.loPct);
    case "setBucket": return setBucket(s, a.key, a.patch);
    case "setCorrEnabled": return setCorrEnabled(s, a.on);
    case "setMixPreset": return setMixPreset(s, a.key);
    case "setMixPct": return setMixPct(s, a.key, a.pct);
    case "addEmployee": return addEmployee(s, a.employee);
    case "updateEmployee": return updateEmployee(s, a.id, a.patch);
    case "removeEmployee": return removeEmployee(s, a.id);
    case "applyRetr": return applyRetrResult(s, a.result);
    case "syncAvgLoan": return syncAvgLoan(s);
  }
};
