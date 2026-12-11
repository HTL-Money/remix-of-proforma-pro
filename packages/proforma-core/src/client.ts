// The one place a host hands over credentials.
//
// A ProFormaTransport is the whole network surface the engine needs: POST a
// JSON body to a Supabase Edge Function, and (optionally, for signed-in team
// members) read the shared retr_reports store. The app adapts its supabase-js
// singleton to this interface; a host that embeds the calculator calls
// createProFormaClient with its project URL, the PUBLISHABLE key and, when a
// user is signed in, that user's access token. Nothing here is a secret —
// the publishable key ships in every browser bundle by design — and a secret
// key is refused outright so it can never be pasted in by mistake.

import type { RetrParseResult } from "./retr/parseText";
import type { StoredRetrReport } from "./retr/lookup";

export interface FunctionResponse<T> {
  /** HTTP status of the function call. */
  status: number;
  /** Parsed JSON body, or null when the body was empty or not JSON. */
  data: T | null;
}

export interface ProFormaTransport {
  /** POST `body` as JSON to the Edge Function `name`. Resolves for ANY HTTP
   *  status (callers decide what a 4xx means); rejects only when the request
   *  itself could not be made. */
  invoke<T = unknown>(name: string, body: unknown): Promise<FunctionResponse<T>>;
  /** The shared RETR report store (team-only RLS). Absent on anonymous
   *  transports; errors propagate so the UI can show them. */
  getStoredReport?: (nmls: string) => Promise<StoredRetrReport | null>;
}

export type AccessTokenSource = string | null | undefined | (() => string | null | undefined | Promise<string | null | undefined>);

export interface ProFormaClientOptions {
  /** e.g. https://<ref>.supabase.co — no trailing slash needed. */
  supabaseUrl: string;
  /** The project's publishable (anon) key. A secret/service-role key throws. */
  anonKey: string;
  /** A signed-in user's access token (JWT), or a getter the client calls per
   *  request so a host can hand over a refreshed token. Omit for anonymous. */
  accessToken?: AccessTokenSource;
  /** Consult retr_reports after a live miss. Only useful when accessToken is
   *  a team member's; defaults to true when accessToken is provided. */
  sharedStore?: boolean;
  /** Injected for tests; defaults to the global fetch. */
  fetch?: typeof fetch;
}

const RETR_TABLE = "retr_reports";
const RETR_BUCKET = "retr-reports";

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** base64url → UTF-8 string, with no runtime dependency (no atob, no Buffer)
 *  so it behaves identically in a browser, Node, Deno and a test runner. */
const decodeBase64Url = (input: string): string | null => {
  const s = input.replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
  const bytes: number[] = [];
  let acc = 0, bits = 0;
  for (const ch of s) {
    const v = B64.indexOf(ch);
    if (v < 0) return null;
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((acc >> bits) & 0xff);
    }
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes));
  } catch {
    return null;
  }
};

const decodeJwtPayload = (token: string): Record<string, unknown> | null => {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const json = decodeBase64Url(parts[1]);
  if (json == null) return null;
  try {
    const parsed: unknown = JSON.parse(json);
    return parsed && typeof parsed === "object" ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
};

/**
 * Throws unless `key` is a publishable key: either the new `sb_publishable_…`
 * format or a legacy anon JWT. A `sb_secret_…` key or a JWT whose role is
 * `service_role` bypasses Row Level Security entirely and must never reach a
 * browser or an embedding host; refusing it here is the guard.
 */
export const assertPublishableKey = (key: string): void => {
  const k = (key ?? "").trim();
  if (!k) throw new Error("ProFarmA: anonKey is required.");
  if (k.startsWith("sb_secret_")) throw new Error("ProFarmA: refusing a secret key (sb_secret_…). Use the publishable key.");
  if (k.startsWith("sb_publishable_")) return;
  const payload = decodeJwtPayload(k);
  if (!payload) throw new Error("ProFarmA: anonKey is neither a publishable key nor a JWT.");
  if (payload.role === "service_role") {
    throw new Error("ProFarmA: refusing a service-role key. Use the publishable (anon) key.");
  }
  if (payload.role !== "anon") {
    throw new Error("ProFarmA: anonKey must be the project's anon key.");
  }
};

const resolveToken = async (src: AccessTokenSource): Promise<string | null> => {
  const v = typeof src === "function" ? await src() : src;
  return v ? v : null;
};

interface StoredRow {
  nmls: string;
  lo_name: string | null;
  parsed: RetrParseResult;
  pdf_path: string | null;
  updated_at: string;
}

/** Build a fetch-based transport for a Supabase project. */
export const createProFormaClient = (opts: ProFormaClientOptions): ProFormaTransport => {
  assertPublishableKey(opts.anonKey);
  const base = opts.supabaseUrl.replace(/\/+$/, "");
  if (!/^https?:\/\//.test(base)) throw new Error("ProFarmA: supabaseUrl must be an http(s) URL.");
  const fetchImpl = opts.fetch ?? fetch;

  const headers = async (): Promise<Record<string, string>> => {
    const token = await resolveToken(opts.accessToken);
    return {
      apikey: opts.anonKey,
      Authorization: `Bearer ${token ?? opts.anonKey}`,
      "Content-Type": "application/json",
    };
  };

  const invoke = async <T,>(name: string, body: unknown): Promise<FunctionResponse<T>> => {
    const res = await fetchImpl(`${base}/functions/v1/${name}`, {
      method: "POST",
      headers: await headers(),
      body: JSON.stringify(body ?? {}),
    });
    let data: T | null = null;
    try {
      data = (await res.json()) as T;
    } catch {
      data = null;
    }
    return { status: res.status, data };
  };

  const wantStore = opts.sharedStore ?? Boolean(opts.accessToken);
  const getStoredReport = async (nmls: string): Promise<StoredRetrReport | null> => {
    const q = new URLSearchParams({
      select: "nmls,lo_name,parsed,pdf_path,updated_at",
      nmls: `eq.${nmls}`,
      limit: "1",
    });
    const res = await fetchImpl(`${base}/rest/v1/${RETR_TABLE}?${q.toString()}`, {
      method: "GET",
      headers: await headers(),
    });
    if (!res.ok) {
      let message = `retr_reports lookup failed (${res.status})`;
      try {
        const err = (await res.json()) as { message?: string };
        if (err?.message) message = err.message;
      } catch { /* keep the status message */ }
      throw new Error(message);
    }
    const rows = (await res.json()) as StoredRow[];
    const row = Array.isArray(rows) ? rows[0] : undefined;
    if (!row) return null;
    return {
      nmls: row.nmls,
      loName: row.lo_name,
      parsed: row.parsed,
      pdfUrl: row.pdf_path ? `${base}/storage/v1/object/public/${RETR_BUCKET}/${row.pdf_path.replace(/^\/+/, "")}` : null,
      updatedAt: row.updated_at,
    };
  };

  return wantStore ? { invoke, getStoredReport } : { invoke };
};
