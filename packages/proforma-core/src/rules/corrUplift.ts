// What the correspondent channel adds on top of a broker-only pro forma: the
// number behind the "Correspondent adds $X" card.

import { calculate, calculateBrokerOnly, type Calc, type ModelState } from "../engine/proforma";

/** Difference in final LO net comp between the full model and broker-only. */
export const corrUplift = (withCorr: Calc, brokerOnly: Calc): number =>
  withCorr.finalLoNetComp - brokerOnly.finalLoNetComp;

/** Convenience: compute both scenarios from state. */
export const corrUpliftFor = (s: ModelState): number =>
  corrUplift(calculate(s), calculateBrokerOnly(s));

/** True when any correspondent bucket is switched on. */
export const isCorrActive = (s: Pick<ModelState, "buckets">): boolean =>
  s.buckets.some(b => b.channel === "Correspondent" && b.active);
