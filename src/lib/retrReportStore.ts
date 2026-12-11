// Shared RETR report store. The lookup order (live API, then the team-only
// store) is decided in @htl/proforma-core (retr/lookup); this module binds it
// to the app's Supabase client and keeps the admin-only upload here, since
// uploading a PDF is an app concern, not an engine one.

import type { RetrParseResult, StoredRetrReport } from "@htl/proforma-core";
import {
  fetchRetrFromApi as fetchRetrFromApiWith, lookupProduction, RETR_DEFAULT_RANGE, type RetrDateRange,
} from "@htl/proforma-core";
import { requireSupabase, supabase } from "@/lib/supabaseClient";
import { appTransport, getRetrReportWith, requireTransport } from "@/lib/proformaClient";

export type { StoredRetrReport } from "@htl/proforma-core";
export { normalizeNmls } from "@htl/proforma-core";

const TABLE = "retr_reports";
const BUCKET = "retr-reports";

/** Live RETR pull; null for every "no live data" case. */
export const fetchRetrFromApi = async (
  nmls: string,
  dateRange: RetrDateRange = RETR_DEFAULT_RANGE,
): Promise<StoredRetrReport | null> => {
  const transport = appTransport();
  if (!transport) return null;
  return fetchRetrFromApiWith(transport, nmls, dateRange);
};

export const getRetrReport = (nmls: string): Promise<StoredRetrReport | null> =>
  getRetrReportWith(requireSupabase(), nmls);

/**
 * Live API first, then the shared report store. `sharedStore: false` skips
 * the store — anonymous visitors must, since retr_reports is readable only by
 * signed-in team members (any role; uploads are admin-only) and the query
 * would just come back empty.
 */
export const lookupRetrReport = (
  nmls: string,
  opts?: { sharedStore?: boolean; dateRange?: RetrDateRange },
): Promise<StoredRetrReport | null> => lookupProduction(requireTransport(), nmls, opts);

export const saveRetrReport = async (nmls: string, parsed: RetrParseResult, pdf: File): Promise<string | null> => {
  const sb = requireSupabase();
  const pdfPath = `${nmls}.pdf`;
  const { error: uploadError } = await sb.storage
    .from(BUCKET)
    .upload(pdfPath, pdf, { upsert: true, contentType: "application/pdf" });
  if (uploadError) throw new Error(uploadError.message);
  const { error } = await sb.from(TABLE).upsert({
    nmls,
    lo_name: parsed.recruitName,
    parsed,
    pdf_path: pdfPath,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  return sb.storage.from(BUCKET).getPublicUrl(pdfPath).data.publicUrl;
};

export const isCloudConfigured = (): boolean => supabase !== null;
