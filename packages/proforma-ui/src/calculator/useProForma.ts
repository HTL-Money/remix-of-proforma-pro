import * as React from "react";
import {
  activeMixPreset,
  buildLedger,
  calculate,
  calculateBrokerOnly,
  corrUplift,
  defaultState,
  isCorrActive,
  proformaReducer,
  syncAvgLoan,
  type Bucket,
  type Calc,
  type ChannelKey,
  type Employee,
  type Ledger,
  type LoanTypeMix,
  type ModelState,
  type PlainField,
  type ProFormaAction,
  type RetrParseResult,
} from "@htl/proforma-core";

/** Every transition keeps the average loan in step with volume ÷ files. */
const reduce = (s: ModelState, a: ProFormaAction): ModelState => syncAvgLoan(proformaReducer(s, a));

const newId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2, 12);

export interface ProFormaActions {
  patch: (patch: Partial<Pick<ModelState, PlainField>>) => void;
  setCurrentSplit: (currentSplit: number | null) => void;
  setSplitOverride: (loPct: number | null) => void;
  setBucket: (key: ChannelKey, patch: Partial<Bucket>) => void;
  setCorrEnabled: (on: boolean) => void;
  setMixPreset: (key: string) => void;
  setMixPct: (key: keyof LoanTypeMix, pct: number) => void;
  addEmployee: (employee: Omit<Employee, "id">) => void;
  updateEmployee: (id: string, patch: Partial<Employee>) => void;
  removeEmployee: (id: string) => void;
  applyRetr: (result: RetrParseResult) => void;
  replace: (state: ModelState) => void;
  reset: () => void;
}

export interface ProForma {
  state: ModelState;
  calc: Calc;
  /** The same model with every correspondent bucket off. */
  brokerOnly: Calc;
  ledger: Ledger;
  corrActive: boolean;
  /** What the correspondent channel adds over broker-only, in net comp. */
  corrUplift: number;
  hasPayroll: boolean;
  /** The mix preset the current percentages match exactly, or null. */
  mixPreset: string | null;
  dispatch: React.Dispatch<ProFormaAction>;
  actions: ProFormaActions;
}

/**
 * The headless calculator: state, the derived calculation and bound actions.
 * Every rule runs in `@htl/proforma-core`; this hook only holds the state and
 * memoizes what the components read. Persist `state` however the host likes
 * and hand it back as `initial` to resume.
 */
export function useProForma(initial?: ModelState | (() => ModelState)): ProForma {
  const [state, dispatch] = React.useReducer(reduce, initial, init =>
    syncAvgLoan(typeof init === "function" ? init() : init ?? defaultState()),
  );
  const calc = React.useMemo(() => calculate(state), [state]);
  const brokerOnly = React.useMemo(() => calculateBrokerOnly(state), [state]);
  const ledger = React.useMemo(() => buildLedger(state, calc), [state, calc]);
  const actions = React.useMemo<ProFormaActions>(
    () => ({
      patch: patch => dispatch({ type: "patch", patch }),
      setCurrentSplit: currentSplit => dispatch({ type: "setCurrentSplit", currentSplit }),
      setSplitOverride: loPct => dispatch({ type: "setSplitOverride", loPct }),
      setBucket: (key, patch) => dispatch({ type: "setBucket", key, patch }),
      setCorrEnabled: on => dispatch({ type: "setCorrEnabled", on }),
      setMixPreset: key => dispatch({ type: "setMixPreset", key }),
      setMixPct: (key, pct) => dispatch({ type: "setMixPct", key, pct }),
      addEmployee: employee => dispatch({ type: "addEmployee", employee: { id: newId(), ...employee } }),
      updateEmployee: (id, patch) => dispatch({ type: "updateEmployee", id, patch }),
      removeEmployee: id => dispatch({ type: "removeEmployee", id }),
      applyRetr: result => dispatch({ type: "applyRetr", result }),
      replace: next => dispatch({ type: "replace", state: next }),
      reset: () => dispatch({ type: "reset" }),
    }),
    [],
  );
  return {
    state,
    calc,
    brokerOnly,
    ledger,
    corrActive: isCorrActive(state),
    corrUplift: corrUplift(calc, brokerOnly),
    hasPayroll: state.employees.length > 0,
    mixPreset: activeMixPreset(state.loanTypeMix),
    dispatch,
    actions,
  };
}
