import { describe, expect, it } from "vitest";
import { assertPublishableKey, createProFormaClient } from "./client";

const b64url = (s: string) => Buffer.from(s, "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const jwt = (payload: Record<string, unknown>) => `${b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }))}.${b64url(JSON.stringify(payload))}.sig`;

const ANON = jwt({ iss: "supabase", ref: "bmdikaxkzlgqxcibmqon", role: "anon", iat: 1, exp: 2 });
const SERVICE = jwt({ iss: "supabase", ref: "bmdikaxkzlgqxcibmqon", role: "service_role", iat: 1, exp: 2 });

describe("assertPublishableKey — a secret can never be handed to the client", () => {
  it("accepts the anon JWT and the new publishable format", () => {
    expect(() => assertPublishableKey(ANON)).not.toThrow();
    expect(() => assertPublishableKey("sb_publishable_abc123")).not.toThrow();
  });
  it("refuses a service-role JWT", () => {
    expect(() => assertPublishableKey(SERVICE)).toThrow(/service-role/);
  });
  it("refuses an sb_secret_ key", () => {
    expect(() => assertPublishableKey("sb_secret_abc123")).toThrow(/secret key/);
  });
  it("refuses an empty, malformed or non-anon key", () => {
    expect(() => assertPublishableKey("")).toThrow(/required/);
    expect(() => assertPublishableKey("not-a-jwt")).toThrow(/neither/);
    expect(() => assertPublishableKey("a.b.c")).toThrow(/neither/);
    expect(() => assertPublishableKey(jwt({ role: "authenticated" }))).toThrow(/anon key/);
  });
});

interface Recorded { url: string; init: RequestInit }

const fakeFetch = (status: number, body: unknown) => {
  const calls: Recorded[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return {
      status,
      ok: status >= 200 && status < 300,
      json: async () => {
        if (body === undefined) throw new Error("no body");
        return body;
      },
    };
  }) as unknown as typeof fetch;
  return { f, calls };
};

describe("createProFormaClient", () => {
  it("refuses a service key at construction and a non-http URL", () => {
    expect(() => createProFormaClient({ supabaseUrl: "https://x.supabase.co", anonKey: SERVICE })).toThrow(/service-role/);
    expect(() => createProFormaClient({ supabaseUrl: "x.supabase.co", anonKey: ANON })).toThrow(/http/);
  });

  it("POSTs JSON to the function with the anon key as apikey and bearer when anonymous", async () => {
    const { f, calls } = fakeFetch(200, { ok: true });
    const c = createProFormaClient({ supabaseUrl: "https://x.supabase.co/", anonKey: ANON, fetch: f });
    const r = await c.invoke("retr-proxy", { nmlsId: 1, dateRange: 12 });
    expect(r).toEqual({ status: 200, data: { ok: true } });
    expect(calls[0].url).toBe("https://x.supabase.co/functions/v1/retr-proxy");
    expect(calls[0].init.method).toBe("POST");
    expect(calls[0].init.body).toBe(JSON.stringify({ nmlsId: 1, dateRange: 12 }));
    const h = calls[0].init.headers as Record<string, string>;
    expect(h.apikey).toBe(ANON);
    expect(h.Authorization).toBe(`Bearer ${ANON}`);
    expect(h["Content-Type"]).toBe("application/json");
    expect(c.getStoredReport).toBeUndefined(); // anonymous: no team store
  });

  it("uses the signed-in user's token as bearer, resolving a getter per request", async () => {
    const { f, calls } = fakeFetch(200, {});
    let token = "user-token-1";
    const c = createProFormaClient({ supabaseUrl: "https://x.supabase.co", anonKey: ANON, accessToken: () => token, fetch: f });
    await c.invoke("send-recap", {});
    token = "user-token-2";
    await c.invoke("send-recap", {});
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe("Bearer user-token-1");
    expect((calls[1].init.headers as Record<string, string>).Authorization).toBe("Bearer user-token-2");
    expect((calls[1].init.headers as Record<string, string>).apikey).toBe(ANON);
  });

  it("resolves (never rejects) on a 4xx/5xx and on a non-JSON body", async () => {
    const { f } = fakeFetch(409, { error: "already_claimed", message: "Taken." });
    const c = createProFormaClient({ supabaseUrl: "https://x.supabase.co", anonKey: ANON, fetch: f });
    expect(await c.invoke("send-recap", {})).toEqual({ status: 409, data: { error: "already_claimed", message: "Taken." } });
    const empty = fakeFetch(502, undefined);
    const c2 = createProFormaClient({ supabaseUrl: "https://x.supabase.co", anonKey: ANON, fetch: empty.f });
    expect(await c2.invoke("send-recap", {})).toEqual({ status: 502, data: null });
  });

  it("reads the shared store through PostgREST with the same headers, and builds the public PDF URL", async () => {
    const row = { nmls: "123456", lo_name: "Jane", parsed: { annualFiles: 1 }, pdf_path: "123456.pdf", updated_at: "2026-01-01T00:00:00Z" };
    const { f, calls } = fakeFetch(200, [row]);
    const c = createProFormaClient({ supabaseUrl: "https://x.supabase.co", anonKey: ANON, accessToken: "tok", fetch: f });
    const r = await c.getStoredReport!("123456");
    expect(calls[0].url).toBe("https://x.supabase.co/rest/v1/retr_reports?select=nmls%2Clo_name%2Cparsed%2Cpdf_path%2Cupdated_at&nmls=eq.123456&limit=1");
    expect(calls[0].init.method).toBe("GET");
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
    expect(r).toEqual({
      nmls: "123456", loName: "Jane", parsed: { annualFiles: 1 }, updatedAt: "2026-01-01T00:00:00Z",
      pdfUrl: "https://x.supabase.co/storage/v1/object/public/retr-reports/123456.pdf",
    });
  });

  it("store: null when nothing is on file, an Error with the server's message on failure", async () => {
    const none = fakeFetch(200, []);
    const c = createProFormaClient({ supabaseUrl: "https://x.supabase.co", anonKey: ANON, sharedStore: true, fetch: none.f });
    expect(await c.getStoredReport!("1")).toBeNull();
    const denied = fakeFetch(401, { message: "JWT expired" });
    const c2 = createProFormaClient({ supabaseUrl: "https://x.supabase.co", anonKey: ANON, sharedStore: true, fetch: denied.f });
    await expect(c2.getStoredReport!("1")).rejects.toThrow("JWT expired");
  });
});
