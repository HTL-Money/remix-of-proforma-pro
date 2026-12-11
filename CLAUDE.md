# ProFarmA — working notes for Claude

Recruiting pro forma tool for Hometown Lending. Vite + React + TypeScript on
Vercel, Supabase (Postgres + RLS + Deno edge functions), M365 Graph for email.

## Verify before you claim

`npx vitest run` · `npx tsc -p tsconfig.app.json --noEmit` ·
`npx tsc -p packages/proforma-core/tsconfig.json --noEmit` (strict) ·
`npx tsc -p packages/proforma-ui/tsconfig.json --noEmit` (strict) ·
`npx eslint .` · `npx vite build` · `npm audit --omit=dev --audit-level=high`
— all seven are what `.github/workflows/ci.yml` runs, and all seven exit 0
on main. `npm run test:ci` builds first so the bundle-hygiene test runs
instead of skipping. The audit step fails on advisories published after the
last green run, so a red CI on an untouched dependency means "bump it", not
"your change broke it".

## Where the engine lives

`packages/proforma-core` (`@htl/proforma-core`, an npm workspace linked into
`node_modules`, `exports` pointing at TS source so Vite/Vitest/tsc need no
build step) holds everything that is not a React component: the engine
(`engine/`), the five page-level rules (`rules/`), the pure state transitions
and reducer (`state/`), RETR mapping/parsing/lookup (`retr/`), the recap
payload and send call (`recap/`), and `createProFormaClient`, the only place
a host hands over credentials (it refuses a service-role key). `src/lib/
proforma.ts`, `bps.ts`, `retrText.ts`, `retrApply.ts`, `retrApi.ts`,
`retrReportStore.ts` and `recapEmail.ts` are re-export shims that bind the
engine to the app's supabase-js client through `src/lib/proformaClient.ts`.
Put a business rule in the package with a test, never in a component.

Two things are duplicated on purpose because a Deno function cannot import
from the package: `engine/splitTiers.ts` ⇔ `send-recap/splitTiers.ts` (whole
file) and the `RecapPayload` interfaces in `recap/payload.ts` ⇔ the top of
`send-recap/template.ts`. A test fails if either pair drifts; edit both.

## Where the UI lives

`packages/proforma-ui` (`@htl/proforma-ui`, same workspace arrangement) holds
the tokens (`src/tokens.ts` as hex, `src/tokens.css` as `--pf-*` custom
properties), a `pf-`-prefixed Tailwind build scoped to `.pf-root`, and the
primitives in `src/primitives/`, each shown in every state on `/design`
(team-only, `@htl/proforma-ui/gallery`). Its README has the rules; the two
that bite: hosts restyle by overriding tokens, never classes, and a primitive
is added when a page needs it, not before. The recap email's hex `BRAND`
constants in `send-recap/template.ts` are a copy of the palette a Deno
function cannot import; `tokens.test.ts` fails if they drift.

Fonts are self-hosted (`@fontsource/inter`, `@fontsource/playfair-display`,
imported in `src/main.tsx`) because the CSP in `vercel.json` allows `style-src`
and `font-src` from `'self'` only — the old Google Fonts `<link>` was blocked
and production rendered in system fonts for months. Don't put the link back.

The app's own pages use the same palette through the `pf` colour namespace in
the root `tailwind.config.ts` (`bg-pf-canvas`, `text-pf-ink-muted`,
`border-pf-border`…), built from the package's Tailwind preset so a page and
the components inside it read the same `--pf-*` variables. The package's own
`pf-` utilities are generated only for files inside the package; an app file
that uses one gets no CSS. The shadcn tokens left in `src/index.css`
(`--primary`, `--border`…) exist for the four shadcn pieces the host still
mounts — toast, sonner, tooltip and the mobile nav sheet — nothing else should
read them. The calculator page (`src/pages/Index.tsx`) is a thin host around
`<ProFormaCalculator>`: it owns the visitor's identity, the gate and deep
link, the RETR lookups, local persistence and the send; the package owns the
rest and has no network, toasts or secrets.

There is no Deno here; `npx tsc --noEmit
--allowImportingTsExtensions --module esnext --moduleResolution bundler
--target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --strict
supabase/functions/<fn>/index.ts` is the closest check for an edge function.

## This container's two traps

**The Supabase CLI does not work here** (the egress proxy breaks its transport),
and `$SUPABASE_ACCESS_TOKEN` (Management API) has been expired since at least
2026-10-16. Use the Supabase MCP tools: `execute_sql` for SQL,
`deploy_edge_function` (pass every file the entrypoint imports, including
`../unsubscribe/token.ts`-style cross-function files, and keep each function's
existing `verify_jwt`: send-recap, recruit-optin, unsubscribe and auth-email are
`false`). Project ref: `bmdikaxkzlgqxcibmqon`. Two MCP limits found the hard
way: any statement containing `drop` or `delete` is held for an interactive
confirmation that never arrives in an unattended run (the call times out at
60 s and nothing is applied — use `alter policy`, `create … if not exists`,
or leave the step for the owner), and `storage.objects` policies can only be
changed by the storage admin role (Dashboard → Storage → Policies).

**Migrations are recorded by hand.** The ledger
(`supabase_migrations.schema_migrations`) was created on 2026-10-16 and
backfilled; `apply_migration` would record its own timestamp as the version,
which never matches the file. So: write the file as `YYYYMMDDHHMMSS_name.sql`,
apply its statements with `execute_sql`, then `insert into
supabase_migrations.schema_migrations (version, name)` with the filename's
version. `list_migrations` must equal the file count.

**Chromium cannot reach supabase.co through the proxy** — calls die with
`ERR_CONNECTION_RESET`, and a browser test will look like it "just didn't send".
Run a localhost relay that forwards to Supabase using Node's fetch (which does
honour the proxy), rebuild with `VITE_SUPABASE_URL=http://127.0.0.1:<port>`, and
launch Chromium with `--proxy-server=$HTTPS_PROXY
--proxy-bypass-list=127.0.0.1;localhost`. Playwright lives at
`/opt/node22/lib/node_modules/playwright`, Chromium at
`/opt/pw-browsers/chromium`; never run `playwright install`.

## Multi-agent workflows: compact between stages, always

Fan-out workflows do not overspend on the work — they overspend on carrying it
around. Three rules, and they belong in the script as code, not in a prompt as a
request, because a prompt is a suggestion an agent can ignore:

1. **Every agent returns a schema-bounded digest, never prose.** Put `maxItems`
   on the array and `maxLength` on each string. That is a hard ceiling on cost
   per item, chosen by you. An agent asked for "findings" with no schema returns
   paragraphs, and every later stage pays for them again.
2. **Dedupe in plain JS against everything ever seen** — a `Set` of keys, not the
   confirmed list. Dedupe against the confirmed list and anything a judge
   rejected comes back next round, so the loop never converges.
3. **Guard the budget and reserve headroom for the final stage.** Check
   `budget.remaining()` before spawning a round, and keep enough back to
   synthesize. Discovery that consumes the whole budget produces no answer.

Prefer `pipeline()` to `parallel()` so each item flows through all its stages
without a barrier. Reach for a barrier only when a stage genuinely needs every
prior result at once (deduping across the full set, or an early exit on zero).

`.claude/workflows/compacting-fanout.js` is the working template — copy it
rather than rebuilding the pattern. Run it with
`Workflow({ name: 'compacting-fanout', args: { goal, targets } })`.

Note that `/compact` is the user's to invoke, not yours; what you control is
whether a workflow needed compacting in the first place.

## Outward-facing actions need a person's word

This project emails real loan officers and real recruits. Sending to anyone
other than a fixed admin address, provisioning accounts, and scheduling a send
are the owner's calls — confirm first, every time, even when a previous
approval feels like it should carry over.

Scheduled work lives in **Postgres `pg_cron` + `pg_net`**, not in session-bound
timers: the container is disposable and has already been rolled back
mid-session once. One-shots should unschedule themselves.

## Where the sharp edges are

- **`is_admin()` gates the CRM.** `app_admins` holds the roster; RLS on
  `target_los`, `stage_events`, `proformas` (update/delete), `recap_emails`
  (delete), both snapshot tables (select) and `retr_reports` (writes) is
  admin-only; SELECT on `proformas`, `recap_emails`, `referral_links` and
  `recruit_optins` is own-row-or-admin. LOs keep the calculator, their own
  links and invites, `retr_reports` reads, and the `lo_sourcing` claim-check.
  `useAuth().isAdmin` is tri-state (`null` = still resolving) and is chrome
  only — never the boundary. `security/rls-audit.md` is the table.
- **`verify_jwt` is not authorization.** It only proves the caller has the anon
  key, which ships in the browser bundle. `weekly-review` checks
  `ADMIN_TASK_KEY` on every action but `collect`; `send-recap` and
  `recruit-optin` resolve the caller through `/auth/v1/user` and gate on that.
  `ADMIN_TASK_KEY` lives in two places that must match: the function secret
  and Vault `admin_task_key` (the pg_cron jobs read Vault). Rotate both.
- **No GET writes.** The consent link and the unsubscribe link render a page
  with one button; the POST records. Corporate link scanners follow every URL
  in a delivered email (9 of the first 10 "consents" and a third of the
  unsubscribes were scanners), so a mutating GET is a bot-driven mutation.
- **The send gates are pure functions.** `send-recap/sourcing.ts` decides
  split, claim, opt-in and repeat; `recruit-optin/rules.ts` decides invites
  and consent expiry. Change the rule there, with its test — not inline in
  the handler. `edgeGates.test.ts` pins the handler's gate order.
- **The recap email's ceiling graphic** overlays numbers onto the owner's
  artwork (`public/email/ceiling-template.jpg`). The artwork is never edited at
  runtime; `SLOTS` in `src/lib/ceilingVisual.ts` is the only thing to
  recalibrate when a new template arrives, and
  `tools/build-ceiling-template.py` is how placeholders get erased offline.
- **First sender wins the 90-day HTL5 claim** (`lo_sourcing`), so attribution is
  taken from a verified JWT, never a client-supplied id.

## Open owner steps from the 2026-10-16 audit

`security/owner-steps-2026-10-16.md`: three policy drops, the storage bucket
write policies, `pg_net` out of `public`, purging the old cron run logs, the
`ADMIN_TASK_KEY` rotation, a fresh `SUPABASE_ACCESS_TOKEN`, Dependabot, Vercel
project access, and un-suppressing the owner's own address.

## Excluding someone from the announcement does not change their password

All 42 roster accounts were provisioned with the one shared temporary password.
Pulling somebody out of `COHORT_EXCLUDE` stops the *email*; it leaves the
*credential* in place. Found 90 minutes before the launch send: six accounts —
`accounting@`, `carloss@`, `mojia@` (all **admins**), plus `mikeh@`,
`adrianag@`, `valeriab@` — still accepted the shared password while being absent
from the announcement and therefore ungated. The password was about to be mailed
to 37 inboxes, one outside our domain, so each was an unlocked door with a key in
transit.

All six were rotated to unique passwords and flagged `must_set_password`.

If you exclude anyone from a credential-bearing send in future, rotate their
password in the same change. The check that catches this:

    # for every account, does the shared password still authenticate?
    POST /auth/v1/token?grant_type=password  → 200 means yes

Expect exactly the announced cohort to return 200, and nobody else. Two of the
six were only caught by sweeping *all* accounts rather than the ones I suspected.
