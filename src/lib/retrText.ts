// Pure RETR PDF-text parsing now lives in @htl/proforma-core (retr/parseText).
// src/lib/retrParser.ts still does the pdfjs extraction and delegates here.
export type { RetrParseResult } from "@htl/proforma-core";
export { num, parseRetrText } from "@htl/proforma-core";
