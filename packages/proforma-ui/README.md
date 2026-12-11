# @htl/proforma-ui

Design tokens, a Tailwind preset and React primitives for the Hometown Lending
pro forma. Built to be dropped into another app: every utility class is
prefixed `pf-`, every colour is a `--pf-*` custom property, and the stylesheet
carries no global reset, so it sits next to a host's Tailwind, Bootstrap or
plain CSS without touching the host's elements.

## Use

```tsx
import "@htl/proforma-ui/styles.css";
import { PfRoot, Button, Field, Input } from "@htl/proforma-ui";

export function Example() {
  return (
    <PfRoot>
      <Field label="NMLS number" hint="Digits only">
        <Input inputMode="numeric" />
      </Field>
      <Button variant="accent">Continue</Button>
    </PfRoot>
  );
}
```

`<PfRoot>` is required once around anything from this package. It scopes the
reset and the font stack (`.pf-root`), sets the theme (`data-pf-theme`) and
provides the tooltip context. Overlays (dialogs, selects, tooltips) are
portalled to `<body>` and carry the root class and theme with them.

Fonts are the host's call. The tokens name Inter and Playfair Display and fall
back to the system stacks; the app self-hosts both through `@fontsource/*`.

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

`src/tokens.ts` lists every token with its hex value (`PF_LIGHT`, `PF_DARK`)
and `src/tokens.css` is the same list as custom properties. Dark mode is
token-complete: set `data-pf-theme="dark"` on any ancestor (or `theme="dark"`
on `PfRoot`). The app does not switch it on; the `/design` page has a toggle.

## What is in the box

| Export | What it is |
|---|---|
| `PfRoot`, `usePfTheme` | the scope wrapper and its theme |
| `Button`, `Spinner` | primary (navy), accent (green), secondary, ghost, danger, link; sm/md/lg/icon; `loading`, `asChild` |
| `Input`, `Textarea`, `Select`, `Switch`, `Checkbox`, `Segmented`, `Tabs*` | form controls; `Input` takes `leading`/`trailing` adornments and `align="right"` for money |
| `Field`, `Label` | label + control + hint/error, wired with `id`, `aria-describedby`, `aria-invalid` |
| `Dialog*`, `AlertDialog*`, `Tooltip` | Radix overlays, themed and portalled |
| `Card*`, `Stat`, `Badge`, `Callout`, `Separator`, `Skeleton` | surfaces and feedback |
| `Table*` | the ledger: `numeric` cells right-align in tabular figures, `emphasis` bolds the column that matters |
| `DesignGallery` | every primitive in every state, mounted at `/design` in the app |
| `cn` | `clsx` + `tailwind-merge` configured for the `pf-` prefix |
| `tokens` (`PF_LIGHT`, `PF_DARK`, `PF_BRAND`, `pfColor`) | the palette as data |
| `tailwind.preset` | for a host that compiles its own Tailwind against the same tokens |

## Rules

- No business logic. Rates, tiers, clamps and payload shapes live in
  `@htl/proforma-core`; this package renders what it is given.
- No secrets, no network. Components take data and callbacks.
- One accent per screen. Green marks the gain and the action that advances a
  recruit (send, continue); everything else is navy, ink or neutral.
- Numbers are tabular and right-aligned. Text inputs are 16px on phones so iOS
  never zooms.
- The recap email cannot import this package (Deno). Its `BRAND` hex literals
  in `supabase/functions/send-recap/template.ts` are checked against
  `PF_BRAND` by `tokens.test.ts`; change both.

## Layout

```
tailwind.preset.ts   theme → --pf-* variables (shared with the app's config)
tailwind.config.ts   this package's build: pf- prefix, preflight off, scoped reset
src/tokens.ts        the palette as hex + helpers
src/tokens.css       the palette as custom properties (light + dark)
src/styles.css       @import tokens, @config, base reset scoped to .pf-root, utilities
src/PfRoot.tsx       scope wrapper
src/primitives/      one file per component
src/DesignGallery.tsx
```

Checks: `npx tsc -p packages/proforma-ui/tsconfig.json --noEmit` (strict) and
`npx vitest run packages/proforma-ui`.
