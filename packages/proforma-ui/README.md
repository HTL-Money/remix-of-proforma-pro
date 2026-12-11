# @htl/proforma-ui

Design tokens, a Tailwind preset and the React primitives the Hometown Lending
pro forma is built from. Built to be dropped into another app: every utility
class is prefixed `pf-`, every colour is a `--pf-*` custom property, and the
stylesheet's reset is scoped to `.pf-root`, so it sits next to a host's
Tailwind, Bootstrap or plain CSS without touching the host's elements.

## Use

```tsx
import "@htl/proforma-ui/styles.css";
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
(dialogs, selects) are portalled to `<body>` and carry the root class with
them. Fonts are the host's call: the tokens name Inter and Playfair Display and
fall back to the system stacks; the app self-hosts both through `@fontsource/*`.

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

## What is in the box

| Export | What it is |
|---|---|
| `PfRoot` | the scope wrapper |
| `Button`, `Spinner` | primary (navy), accent (green), secondary, ghost, danger, link; sm/md/lg/icon; `loading`, `asChild` |
| `Input`, `MoneyInput`, `Select`, `Switch`, `Segmented` | form controls; `Input` takes `leading`/`trailing` adornments and `align="right"`; `MoneyInput` parses shorthand and commits on blur or Enter |
| `Field`, `Label` | label + control + hint/error, wired with `id`, `aria-describedby`, `aria-invalid` |
| `Dialog*`, `AlertDialog*` | Radix overlays, portalled |
| `Card*`, `Disclosure` | surfaces; `Disclosure` is a card section that folds |
| `Stat`, `Badge`, `Callout` | a labelled number, a status pill, an inline notice |
| `Table*` | the ledger: `numeric` cells right-align in tabular figures, `emphasis` bolds the column that matters |
| `cn` | `clsx` + `tailwind-merge` configured for the `pf-` prefix |
| `PF_PALETTE`, `PF_BRAND` | the palette as data |
| `@htl/proforma-ui/gallery` | `DesignGallery`: every primitive in every state, mounted at `/design` in the app |
| `@htl/proforma-ui/tailwind.preset` | for a host that compiles its own Tailwind against the same tokens |

## Rules

- No business logic. Rates, tiers, clamps and payload shapes live in
  `@htl/proforma-core`; this package renders what it is given (it imports
  `parseMoney` from there, nothing else).
- No secrets, no network, no toasts. Components take data and callbacks; the
  host decides how to notify.
- One accent per screen. Green marks the gain and the action that advances a
  recruit (send, continue); everything else is navy, ink or neutral.
- Numbers are tabular and right-aligned. Text inputs are 16px on phones so iOS
  never zooms.
- Add a primitive when a page needs it, not before. Every export here has a
  use in the app or in the next phase's calculator.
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
src/DesignGallery.tsx
```

Checks: `npx tsc -p packages/proforma-ui/tsconfig.json --noEmit` (strict) and
`npx vitest run packages/proforma-ui`.
