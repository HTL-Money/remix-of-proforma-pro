# @htl/proforma-ui

Design tokens, a Tailwind preset, the React primitives and the pro forma
calculator for Hometown Lending. Built to be dropped into another app: every
utility class is prefixed `pf-`, every colour is a `--pf-*` custom property,
and the stylesheet's reset is scoped to `.pf-root`, so it sits next to a host's
Tailwind, Bootstrap or plain CSS without touching the host's elements.

## Use the calculator

```tsx
import "@htl/proforma-ui/styles.css";
import { PfRoot, ProFormaCalculator, useProForma } from "@htl/proforma-ui";

export function Calculator() {
  const proforma = useProForma();            // or useProForma(savedState)
  return (
    <PfRoot>
      <ProFormaCalculator
        proforma={proforma}
        mode="lo"                            // "recruit" | "lo" | "admin"
        onPull={(nmls, range) => pullProduction(nmls, range)}   // optional
        send={{ onSend: email => sendRecap(email), bookingUrl }} // optional
      />
    </PfRoot>
  );
}
```

Import the stylesheet before your own. Its reset is scoped to `.pf-root` and
so has the specificity of one class, the same as a Tailwind utility; a tie
goes to whichever loads later. With the package last, a `text-3xl` of yours on
an `<h1>` inside a `PfRoot` loses to the reset's `font-size: inherit`.

`useProForma(initial?)` is the headless half: `{ state, calc, brokerOnly,
ledger, corrActive, corrUplift, hasPayroll, mixPreset, dispatch, actions }`.
Every state change goes through `@htl/proforma-core`'s reducer, so the rules
(comp clamps, the average-loan derivation, the mix allocation) apply no matter
which component, or which host, made the change.

`mode` is chrome only. `admin` shows the split override; the server re-checks
`is_admin` on every write. `recruit` shows the send card.

The pieces are exported alone for a host that wants another layout:
`ProductionSection`, `ComparisonLedger` (+ `ChannelStrategy`), `BucketsTable`,
`TeamCard` + `TeamDialog`, `SendRecapCard`, `ResultsBar`, and `NmlsGate`, the
front door (the host does the lookup; the form only validates the number).

## Use the primitives

```tsx
import { PfRoot, Button, Field, MoneyInput } from "@htl/proforma-ui";

export function Example() {
  const [volume, setVolume] = useState(48_000_000);
  return (
    <PfRoot>
      <Field label="Annual volume" hint="Shorthand works: 48m, 480k">
        <MoneyInput value={volume} onChange={setVolume} />
      </Field>
      <Button variant="accent">Continue</Button>
    </PfRoot>
  );
}
```

`<PfRoot>` is required once around anything from this package. Overlays
(dialogs, menus, selects) are portalled to `<body>` and carry the root class
with them. Fonts are the host's call: the tokens name Inter and Playfair
Display and fall back to the system stacks; the app self-hosts both through
`@fontsource/*`.

## Restyle with tokens, not classes

```css
/* after importing the stylesheet */
.pf-root {
  --pf-primary: 30 41 59;        /* RGB channels, so alpha modifiers keep working */
  --pf-accent: 5 150 105;
  --pf-radius: 0.375rem;
  --pf-font-sans: "Your Font", system-ui, sans-serif;
}
```

There is one palette (`PF_PALETTE` in `src/tokens.ts`, the same list as custom
properties in `src/tokens.css`). The names are semantic — `surface`, `ink`,
`primary-fg` — so a dark host overrides the values and every component follows.

A host that compiles its own Tailwind can add `@htl/proforma-ui/tailwind.preset`
and get the same names unprefixed (the app does this under a `pf` colour
namespace: `bg-pf-canvas`, `text-pf-ink-muted`). The `pf-` classes themselves
are generated only for this package's files.

## What is in the box

| Export | What it is |
|---|---|
| `PfRoot` | the scope wrapper |
| `useProForma`, `ProFormaCalculator` | the headless hook and the whole calculator |
| `ProductionSection`, `ComparisonLedger`, `ChannelStrategy`, `BucketsTable`, `TeamCard`, `TeamDialog`, `SendRecapCard`, `ResultsBar`, `NmlsGate` | its parts, usable alone |
| `fmtLedger`, `fmtDiff`, `fmtSignedUSD` | the ledger's number formatting |
| `Button`, `Spinner` | primary (navy), accent (green), secondary, ghost, danger, link; sm/md/lg/icon; `loading`, `asChild` |
| `Input`, `MoneyInput`, `Select`, `Switch`, `Segmented` | form controls; `Input` takes `leading`/`trailing` adornments and `align="right"`; `MoneyInput` parses shorthand and commits on blur or Enter |
| `Field`, `Label` | label + control + hint/error, wired with `id`, `aria-describedby`, `aria-invalid` |
| `Dialog*`, `AlertDialog*`, `Menu` | Radix overlays, portalled |
| `Card*`, `Disclosure` | surfaces; `Disclosure` is a card section that folds |
| `Stat`, `Badge`, `Callout` | a labelled number, a status pill, an inline notice |
| `Table*` | the ledger: `numeric` cells right-align in tabular figures, `emphasis` bolds the column that matters |
| `cn` | `clsx` + `tailwind-merge` configured for the `pf-` prefix |
| `PF_PALETTE`, `PF_BRAND` | the palette as data |
| `@htl/proforma-ui/gallery` | `DesignGallery`: every primitive in every state plus the calculator in every mode, mounted at `/design` in the app |
| `@htl/proforma-ui/tailwind.preset` | for a host that compiles its own Tailwind against the same tokens |

## Rules

- No business logic. Rates, tiers, clamps, the ledger and payload shapes live
  in `@htl/proforma-core`; this package renders what the engine computes.
- No secrets, no network, no toasts. Components take data and callbacks
  (`onPull`, `send.onSend`); the host does the request and decides how to
  notify. An error thrown from `onSend` is shown inline in the card.
- One accent per screen. Green marks the gain and the action that advances a
  recruit (send, continue); everything else is navy, ink or neutral.
- Numbers are tabular and right-aligned. Text inputs are 16px on phones so iOS
  never zooms.
- Add a primitive when a page needs it, not before. Every export here has a
  use in the app.
- The recap email cannot import this package (Deno). Its `BRAND` hex literals
  in `supabase/functions/send-recap/template.ts` are checked against
  `PF_BRAND` by `tokens.test.ts`; change both.

## Layout

```
tailwind.preset.ts   theme → --pf-* variables
tailwind.config.ts   this package's build: pf- prefix, preflight off
src/tokens.ts        the palette as hex
src/tokens.css       the palette as custom properties
src/styles.css       @import tokens, @config, base reset scoped to .pf-root, utilities
src/PfRoot.tsx       scope wrapper
src/primitives/      one file per component
src/calculator/      useProForma, ProFormaCalculator and its parts, NmlsGate
src/DesignGallery.tsx
```

Checks: `npx tsc -p packages/proforma-ui/tsconfig.json --noEmit` (strict) and
`npx vitest run packages/proforma-ui`.
