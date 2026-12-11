// The engine now lives in @htl/proforma-core (packages/proforma-core). This
// module keeps the app's historic import path; nothing here has its own logic.
export type {
  ChannelKey, Bucket, Role, PaySource, Employee, LoanTypeMix, ModelState,
  MixPreset, BucketCalc, Calc, SplitTier,
} from "@htl/proforma-core";
export {
  ROLE_OPTIONS, SPLIT_TIERS, OVERRIDE_SPLITS, tierForAnnualVolume,
  BROKER_CAP, CORR_MIN, CORR_MAX, QM_FEE, NONQM_FEE, CORR_FEE,
  defaultBuckets, defaultEmployees, PROCESSOR_DEFAULTS,
  LOA_EXTRA_BONUS, LOAN_PARTNER_EXTRA_BONUS, MIX_PRESETS, defaultState,
  calculate, calculateBrokerOnly, fmtUSD, fmtPct, fmtNum,
} from "@htl/proforma-core";
