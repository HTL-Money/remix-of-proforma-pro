// Production lookup for one NMLS: the live RETR API first, then (for signed-in
// team members) the shared report store. This is the one path the NMLS gate,
// the "Pull live data" button and the ?nmls= deep link all go through.

import type { RetrParseResult } from "./parseText";
import { annualizeLoStats, fetchLoStats, RETR_DEFAULT_RANGE, type RetrDateRange } from "./api";
import type { ProFormaTransport } from "../client";

export interface StoredRetrReport {
  nmls: string;
  loName: string | null;
  parsed: RetrParseResult;
  pdfUrl: string | null;
  updatedAt: string;
}

/** Digits only — "NMLS #123-456" and " 123456 " both become "123456". */
export const normalizeNmls = (raw: string): string => raw.replace(/\D/g, "");

/**
 * Live RETR pull via the retr-proxy Edge Function (which holds the RETR
 * credentials server-side). Returns null for every "no live data" case —
 * credentials not yet set, NMLS unknown, network trouble — so the UI falls
 * back to the shared report store / manual entry.
 */
export const fetchRetrFromApi = async (
  transport: ProFormaTransport,
  nmls: string,
  dateRange: RetrDateRange = RETR_DEFAULT_RANGE,
  now: () => string = () => new Date().toISOString(),
): Promise<StoredRetrReport | null> => {
  const live = await fetchLoStats(transport, nmls, dateRange);
  if (!live) return null;
  const parsed = annualizeLoStats(live.dto, dateRange);
  return {
    nmls,
    loName: parsed.recruitName,
    parsed,
    pdfUrl: null,
    updatedAt: live.fetchedAt ?? now(),
  };
};

export interface LookupOptions {
  /** Consult the shared report store after a live miss. Anonymous visitors
   *  must pass false: retr_reports is readable only by signed-in team members
   *  and the query would just come back empty. Defaults to true. */
  sharedStore?: boolean;
  dateRange?: RetrDateRange;
}

/**
 * Live API first, then the shared report store (when the transport has one
 * and the caller allows it). Store errors propagate — the UI reports them —
 * while live-API misses are silent nulls, exactly as before.
 */
export const lookupProduction = async (
  transport: ProFormaTransport,
  nmls: string,
  opts?: LookupOptions,
): Promise<StoredRetrReport | null> => {
  const live = await fetchRetrFromApi(transport, nmls, opts?.dateRange ?? RETR_DEFAULT_RANGE);
  if (live) return live;
  if (opts?.sharedStore === false) return null;
  if (!transport.getStoredReport) return null;
  return transport.getStoredReport(nmls);
};
