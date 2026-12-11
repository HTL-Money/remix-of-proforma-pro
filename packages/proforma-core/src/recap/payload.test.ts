import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { calculate, defaultState } from "../engine/proforma";
import type { ProFormaTransport } from "../client";
import {
  buildRecapPayload, isValidEmail, sendRecap,
  SUPPRESSED_NEGATIVE_GAIN_MESSAGE, SUPPRESSED_UNSUBSCRIBED_MESSAGE,
} from "./payload";

const here = (rel: string) => fileURLToPath(new URL(rel, import.meta.url));

/** The full text of `export interface <name> { … }` with brace matching. */
const interfaceBlock = (src: string, name: string): string => {
  const start = src.indexOf(`export interface ${name} {`);
  if (start < 0) throw new Error(`interface ${name} not found`);
  let depth = 0;
  for (let i = start; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error(`interface ${name} never closes`);
};

describe("RecapPayload — the app and the email template cannot drift", () => {
  const pkg = readFileSync(here("./payload.ts"), "utf8");
  const tmpl = readFileSync(here("../../../../supabase/functions/send-recap/template.ts"), "utf8");

  it.each(["RecapBucketRow", "RecapPayload"])("%s is byte-identical in template.ts", name => {
    expect(interfaceBlock(pkg, name)).toBe(interfaceBlock(tmpl, name));
  });
});

describe("buildRecapPayload", () => {
  it("carries the engine's figures and flags self-reported production", () => {
    const s = { ...defaultState(), recruitName: "Pat", nmls: "123", annualVolume: 12_000_000, annualFiles: 40, avgLoanAmount: 300_000.4, currentSplit: 2 };
    const calc = calculate(s);
    const p = buildRecapPayload("Draft A", s, calc, "pf-1");
    expect(p.savedName).toBe("Draft A");
    expect(p.loName).toBe("Pat");
    expect(p.avgLoan).toBe(300_000);
    expect(p.currentBps).toBe(200);
    expect(p.loSplit).toBe(calc.loSplitPct);
    expect(p.derivedSplit).toBe(80);
    expect(p.splitSource).toBe("derived");
    expect(p.corrActive).toBe(true);
    expect(p.htl.annual).toBe(calc.finalLoNetComp);
    expect(p.gain.annual).toBe(calc.diffAnnual);
    expect(p.totals.brokerPaidTotal).toBe(calc.salaryObligations);
    expect(p.proformaId).toBe("pf-1");
    expect(p.periodMonths).toBe(12);
    expect(p.selfReported).toBe(true);
  });

  it("currentBps is null when no current split was entered", () => {
    const s = { ...defaultState(), annualVolume: 1_000_000, annualFiles: 4 };
    expect(buildRecapPayload("x", s, calculate(s)).currentBps).toBeNull();
  });
});

describe("isValidEmail", () => {
  it.each(["a@b.co", "  first.last@hometownlend.com ", "x+y@z.io"])("accepts %s", e => expect(isValidEmail(e)).toBe(true));
  it.each(["", "a@b", "a b@c.d", "@x.com", "a@@b.com"])("rejects %j", e => expect(isValidEmail(e)).toBe(false));
});

const transportReturning = (status: number, data: unknown): ProFormaTransport & { bodies: unknown[] } => {
  const bodies: unknown[] = [];
  return {
    bodies,
    async invoke<T>(_name: string, body: unknown) {
      bodies.push(body);
      return { status, data: data as T };
    },
  };
};

describe("sendRecap", () => {
  const s = { ...defaultState(), annualVolume: 10_000_000, annualFiles: 30, currentSplit: 1.5 };
  const recap = buildRecapPayload("x", s, calculate(s));

  it("resolves on a plain 200 and sends only the extras that are set", async () => {
    const t = transportReturning(200, { ok: true });
    await expect(sendRecap(t, "lotest@hometownlend.com", recap, undefined, { docx: "AAA", gif: null })).resolves.toBeUndefined();
    expect(t.bodies[0]).toEqual({ to: "lotest@hometownlend.com", recap, docx: "AAA" });
  });

  it("a 200 with suppressed=true is an unsubscribed address, not a send", async () => {
    await expect(sendRecap(transportReturning(200, { suppressed: true }), "a@b.co", recap)).rejects.toThrow(SUPPRESSED_UNSUBSCRIBED_MESSAGE);
  });

  it("a 200 with suppressed=negative_gain explains the recap was recorded, not emailed", async () => {
    await expect(sendRecap(transportReturning(200, { suppressed: "negative_gain" }), "a@b.co", recap)).rejects.toThrow(SUPPRESSED_NEGATIVE_GAIN_MESSAGE);
  });

  it("on a refusal, `message` wins over the machine-readable `error` code", async () => {
    await expect(sendRecap(transportReturning(409, { error: "already_claimed", message: "Another LO already holds this recruit." }), "a@b.co", recap))
      .rejects.toThrow("Another LO already holds this recruit.");
    await expect(sendRecap(transportReturning(400, { error: "bad recipient" }), "a@b.co", recap)).rejects.toThrow("bad recipient");
    await expect(sendRecap(transportReturning(500, null), "a@b.co", recap)).rejects.toThrow("The recap email couldn't be sent.");
  });
});
