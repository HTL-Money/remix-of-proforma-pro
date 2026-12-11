// Adapts the app's supabase-js singleton to the core engine's transport
// interface. The engine (packages/proforma-core) never touches supabase-js:
// a host that embeds the calculator uses createProFormaClient instead, and
// both paths hit the same Edge Functions with the same anon key + RLS.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { FunctionResponse, ProFormaTransport, RetrParseResult, StoredRetrReport } from "@htl/proforma-core";
import { requireSupabase, supabase } from "@/lib/supabaseClient";

const TABLE = "retr_reports";
const BUCKET = "retr-reports";

/** Read one shared report with supabase-js (team-only RLS). Throws on a
 *  database error so the UI can report it; null when nothing is on file. */
export const getRetrReportWith = async (sb: SupabaseClient, nmls: string): Promise<StoredRetrReport | null> => {
  const { data, error } = await sb
    .from(TABLE)
    .select("nmls, lo_name, parsed, pdf_path, updated_at")
    .eq("nmls", nmls)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const pdfUrl = data.pdf_path
    ? sb.storage.from(BUCKET).getPublicUrl(data.pdf_path).data.publicUrl
    : null;
  return {
    nmls: data.nmls,
    loName: data.lo_name,
    parsed: data.parsed as RetrParseResult,
    pdfUrl,
    updatedAt: data.updated_at,
  };
};

/** Wrap a supabase-js client as a ProFormaTransport. */
export const supabaseTransport = (sb: SupabaseClient): ProFormaTransport => ({
  async invoke<T>(name: string, body: unknown): Promise<FunctionResponse<T>> {
    const { data, error } = await sb.functions.invoke(name, { body });
    if (error) {
      // FunctionsHttpError / FunctionsRelayError carry the function's Response;
      // surface its status and JSON so the engine can read `message`/`error`.
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === "function") {
        let parsed: T | null = null;
        try {
          parsed = (await ctx.json()) as T;
        } catch {
          parsed = null;
        }
        return { status: typeof ctx.status === "number" ? ctx.status : 500, data: parsed };
      }
      // FunctionsFetchError: the request never reached the function.
      throw new Error(error.message || `${name} could not be reached.`);
    }
    return { status: 200, data: (data as T) ?? null };
  },
  getStoredReport: (nmls: string) => getRetrReportWith(sb, nmls),
});

/** The app's transport, or null when Supabase isn't configured. */
export const appTransport = (): ProFormaTransport | null =>
  supabase ? supabaseTransport(supabase) : null;

/** The app's transport, or a user-facing error for toast display. */
export const requireTransport = (): ProFormaTransport => supabaseTransport(requireSupabase());
