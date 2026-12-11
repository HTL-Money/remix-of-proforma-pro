import { describe, expect, it } from "vitest";
import type { ProFormaTransport } from "../client";
import { fetchLoStats, retrNmlsId, type LoanOfficerStatsDto } from "./api";
import { lookupProduction, normalizeNmls, type StoredRetrReport } from "./lookup";

const dto: LoanOfficerStatsDto = {
  firstName: "John", lastName: "Doe", nmlsId: 123456, loanCount: 24, loanVolume: 9_600_000,
  purchaseCount: 18, refiCount: 6, convCount: 12, fhaCount: 8, vaCount: 4,
};

interface FakeOpts {
  status?: number;
  data?: unknown;
  throws?: boolean;
  stored?: StoredRetrReport | null;
  withStore?: boolean;
}

const fake = (o: FakeOpts = {}) => {
  const calls: { name: string; body: unknown }[] = [];
  let storeCalls = 0;
  const t: ProFormaTransport = {
    async invoke<T>(name: string, body: unknown) {
      calls.push({ name, body });
      if (o.throws) throw new Error("network down");
      return { status: o.status ?? 200, data: (o.data ?? null) as T };
    },
  };
  if (o.withStore) {
    t.getStoredReport = async () => { storeCalls++; return o.stored ?? null; };
  }
  return { t, calls, storeCalls: () => storeCalls };
};

describe("normalizeNmls / retrNmlsId", () => {
  it("keeps digits only", () => {
    expect(normalizeNmls(" NMLS #123-456 ")).toBe("123456");
    expect(normalizeNmls("")).toBe("");
  });
  it("accepts only a positive 32-bit integer id", () => {
    expect(retrNmlsId("123456")).toBe(123456);
    expect(retrNmlsId("0")).toBeNull();
    expect(retrNmlsId("abc")).toBeNull();
    expect(retrNmlsId("1.5")).toBeNull();
    expect(retrNmlsId("3000000000")).toBeNull();
  });
});

describe("fetchLoStats", () => {
  it("calls retr-proxy with the numeric id and the window, and returns the dto", async () => {
    const { t, calls } = fake({ data: { ok: true, data: dto, fetchedAt: "2026-09-28T00:00:00Z" } });
    const r = await fetchLoStats(t, "123456", 6);
    expect(calls).toEqual([{ name: "retr-proxy", body: { nmlsId: 123456, dateRange: 6 } }]);
    expect(r).toEqual({ dto, fetchedAt: "2026-09-28T00:00:00Z" });
  });

  it("never calls the function for an invalid id", async () => {
    const { t, calls } = fake({ data: { ok: true, data: dto } });
    expect(await fetchLoStats(t, "abc")).toBeNull();
    expect(calls).toEqual([]);
  });

  it.each([
    ["a 503 (credentials not set)", { status: 503, data: { ok: false, error: "not configured" } }],
    ["ok:false (unknown NMLS)", { status: 200, data: { ok: false } }],
    ["an empty body", { status: 200, data: null }],
    ["a network failure", { throws: true }],
  ])("is a quiet null on %s", async (_label, o) => {
    expect(await fetchLoStats(fake(o).t, "123456")).toBeNull();
  });
});

describe("lookupProduction", () => {
  const stored: StoredRetrReport = {
    nmls: "123456", loName: "Stored Name", pdfUrl: "https://x/y.pdf", updatedAt: "2026-01-01T00:00:00Z",
    parsed: { recruitName: "Stored Name", nmls: "123456", annualVolume: 1, annualFiles: 1, avgLoanAmount: 1, purchaseCount: 1, purchaseVolume: 1, refiCount: 0, refiVolume: 0, byLoanType: { fha: 0, va: 0, conv: 1, nonqm: 0 }, rawText: "", warnings: [] },
  };

  it("prefers the live API and never touches the store on a hit", async () => {
    const f = fake({ data: { ok: true, data: dto, fetchedAt: "2026-09-28T00:00:00Z" }, withStore: true, stored });
    const r = await lookupProduction(f.t, "123456", { dateRange: 3 });
    expect(r?.loName).toBe("John Doe");
    expect(r?.parsed.periodMonths).toBe(3);
    expect(r?.pdfUrl).toBeNull();
    expect(r?.updatedAt).toBe("2026-09-28T00:00:00Z");
    expect(f.storeCalls()).toBe(0);
  });

  it("falls back to the shared store on a live miss", async () => {
    const f = fake({ data: { ok: false }, withStore: true, stored });
    expect(await lookupProduction(f.t, "123456")).toBe(stored);
    expect(f.storeCalls()).toBe(1);
  });

  it("skips the store for anonymous visitors (sharedStore: false) and when the transport has none", async () => {
    const f = fake({ data: { ok: false }, withStore: true, stored });
    expect(await lookupProduction(f.t, "123456", { sharedStore: false })).toBeNull();
    expect(f.storeCalls()).toBe(0);
    expect(await lookupProduction(fake({ data: { ok: false } }).t, "123456")).toBeNull();
  });

  it("lets a store error propagate so the UI can show it", async () => {
    const t: ProFormaTransport = {
      async invoke<T>() { return { status: 200, data: { ok: false } as T }; },
      getStoredReport: async () => { throw new Error("permission denied for table retr_reports"); },
    };
    await expect(lookupProduction(t, "123456")).rejects.toThrow("permission denied");
  });
});
