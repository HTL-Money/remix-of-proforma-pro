// @htl/proforma-core — the ProFarmA engine with no UI and no secrets.
//
//   engine/  split tiers, comp calculation, defaults, formatters
//   rules/   the page-level business rules, each a pure function with a test
//   state/   pure state transitions and a reducer for any UI to sit on
//   retr/    RETR production: API mapping, PDF text parsing, lookup
//   recap/   the recap payload the email is rendered from, and the send call
//   client   createProFormaClient — the one place a host hands over credentials

export * from "./engine/index";
export * from "./rules/index";
export * from "./state/index";
export * from "./retr/index";
export * from "./recap/index";
export type { FunctionResponse, ProFormaTransport, AccessTokenSource, ProFormaClientOptions } from "./client";
export { assertPublishableKey, createProFormaClient } from "./client";
