// The RETR API mapping lives in @htl/proforma-core (retr/api). This module
// keeps the app's import path and binds the live call to the app's transport.

import { fetchLoStats as fetchLoStatsWith, RETR_DEFAULT_RANGE, type LoanOfficerStatsDto, type RetrDateRange } from "@htl/proforma-core";
import { appTransport } from "@/lib/proformaClient";

export type { RetrDateRange, LoanOfficerStatsDto } from "@htl/proforma-core";
export {
  RETR_DEFAULT_RANGE, RETR_RANGE_OPTIONS, periodLabel, periodLabelTitle, annualizeLoStats,
} from "@htl/proforma-core";

/**
 * Live lookup via the retr-proxy Edge Function. Returns null for every
 * "no live data" case — Supabase unconfigured, function not deployed,
 * credentials not set (503), NMLS unknown to RETR, network failure.
 */
export const fetchLoStats = async (
  nmls: string,
  dateRange: RetrDateRange = RETR_DEFAULT_RANGE,
): Promise<{ dto: LoanOfficerStatsDto; fetchedAt: string | null } | null> => {
  const transport = appTransport();
  if (!transport) return null;
  return fetchLoStatsWith(transport, nmls, dateRange);
};
