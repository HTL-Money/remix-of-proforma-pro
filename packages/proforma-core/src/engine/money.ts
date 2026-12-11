// Shorthand-tolerant money parsing for the volume and salary fields:
// "48m" → 48,000,000, "$480k" → 480,000, "2mm" → 2,000,000,
// "48,000,000" → 48,000,000. Empty or junk → 0.
export function parseMoney(raw: string): number {
  const s = raw.trim().toLowerCase().replace(/[$,\s]/g, "");
  if (!s) return 0;
  const m = /^(\d*\.?\d+)(k|m|mm|b)?$/.exec(s);
  if (m) {
    const n = parseFloat(m[1] ?? "");
    const unit = m[2];
    const mult = unit === "k" ? 1e3 : unit === "m" || unit === "mm" ? 1e6 : unit === "b" ? 1e9 : 1;
    return Number.isFinite(n) ? n * mult : 0;
  }
  // Fallback: strip everything non-numeric and take what is left.
  const n = parseFloat(s.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}
