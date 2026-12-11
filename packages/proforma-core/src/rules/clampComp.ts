// Comp-percentage limits per channel. Broker comp is capped by regulation at
// BROKER_CAP; correspondent comp is a published band [CORR_MIN, CORR_MAX].
// The UI used to clamp inline inside a setState updater (and toast from
// there); it now asks this rule and decides what to say.

import { BROKER_CAP, CORR_MAX, CORR_MIN, type Bucket } from "../engine/proforma";

export type CompClamp = "broker-cap" | "corr-min" | "corr-max" | null;

export interface ClampedComp {
  compPct: number;
  /** Which limit fired, or null when the value was already in range. */
  clamped: CompClamp;
}

export const clampComp = (channel: Bucket["channel"], compPct: number): ClampedComp => {
  if (channel === "Broker" && compPct > BROKER_CAP) return { compPct: BROKER_CAP, clamped: "broker-cap" };
  if (channel === "Correspondent") {
    if (compPct < CORR_MIN) return { compPct: CORR_MIN, clamped: "corr-min" };
    if (compPct > CORR_MAX) return { compPct: CORR_MAX, clamped: "corr-max" };
  }
  return { compPct, clamped: null };
};
