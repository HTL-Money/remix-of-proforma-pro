# @htl/proforma-core

The ProFarmA pro forma engine with no UI and no secrets: split tiers, comp
calculation, the page-level business rules, a reducer, RETR production lookup,
and the recap payload the email is rendered from.

Pure TypeScript. No React, no supabase-js. The only I/O is through a
`ProFormaTransport`, which a host gets from `createProFormaClient`.

```ts
import { createProFormaClient, lookupProduction, calculate, defaultState, applyRetrResult } from "@htl/proforma-core";

const client = createProFormaClient({
  supabaseUrl: "https://<ref>.supabase.co",
  anonKey: "<publishable key>",      // a secret / service-role key throws
  accessToken: () => session?.access_token ?? null,  // optional, signed-in users
});

const report = await lookupProduction(client, "123456", { dateRange: 12 });
const state = report ? applyRetrResult({ ...defaultState(), nmls: "123456" }, report.parsed) : defaultState();
const calc = calculate(state);
console.log(calc.finalLoNetComp, calc.diffAnnual);
```

## Layout

| path       | what                                                                                  |
|------------|---------------------------------------------------------------------------------------|
| `engine/`  | `calculate`, `calculateBrokerOnly`, `SPLIT_TIERS`, defaults, formatters, BPS helpers  |
| `rules/`   | `clampComp`, `deriveAvgLoan`, `allocateMix`, `corrUplift`, `resumeOrOverwrite`        |
| `state/`   | pure transitions (`setBucket`, `setSplitOverride`, …) and `proformaReducer`           |
| `retr/`    | RETR API mapping, PDF text parsing, `lookupProduction` (live first, then the store)   |
| `recap/`   | `RecapPayload`, `buildRecapPayload`, `sendRecap`                                      |
| `client`   | `createProFormaClient`, `assertPublishableKey`, the `ProFormaTransport` interface     |

## Two files are duplicated on purpose

A Deno edge function cannot import from this package, and this package must not
reach outside itself, so two things exist twice and a test fails if they drift:

- `engine/splitTiers.ts` ⇔ `supabase/functions/send-recap/splitTiers.ts` (whole file)
- the `RecapBucketRow` / `RecapPayload` interfaces in `recap/payload.ts` ⇔ the top of
  `supabase/functions/send-recap/template.ts`

Edit both or neither.

## Security

- The package holds no credentials. `createProFormaClient` refuses `sb_secret_…`
  keys and any JWT whose role is `service_role`.
- Everything goes through the same Edge Functions, the same anon key and the
  same Row Level Security the app uses. Admin actions still need a
  server-verified JWT; nothing in here grants anything.
