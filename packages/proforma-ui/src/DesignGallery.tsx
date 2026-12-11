import * as React from "react";
import { ArrowRight, DollarSign, Mail, Percent, Search, Send, Trash2 } from "lucide-react";
import { PfRoot } from "./PfRoot";
import { cn } from "./cn";
import { PF_DARK, PF_LIGHT, type PfColorName } from "./tokens";
import type { PfTheme } from "./theme";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogBody,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Badge,
  Button,
  Callout,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Checkbox,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Field,
  Input,
  Label,
  Segmented,
  Select,
  Separator,
  Skeleton,
  Spinner,
  Stat,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableFoot,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Tooltip,
} from "./primitives";

/* ------------------------------------------------------------------ */
/* Sample data. Fictional LO; the numbers only have to be internally    */
/* consistent ($48M × 1.85% = $888k, × 2.25% = $1.08M).                  */
/* ------------------------------------------------------------------ */

const LEDGER = [
  { metric: "Annual volume", today: "$48,000,000", htl: "$48,000,000", diff: "—" },
  { metric: "Comp (BPS)", today: "185", htl: "225", diff: "+40" },
  { metric: "Monthly comp", today: "$74,000", htl: "$90,000", diff: "+$16,000" },
  { metric: "Annual comp", today: "$888,000", htl: "$1,080,000", diff: "+$192,000" },
  { metric: "Units", today: "160", htl: "160", diff: "—" },
];

const TIERS = [
  { range: "Under $20M", lo: "60%", htl: "40%" },
  { range: "$20M – $40M", lo: "70%", htl: "30%" },
  { range: "$40M – $60M", lo: "75%", htl: "25%", current: true },
  { range: "$60M and up", lo: "80%", htl: "20%" },
];

const SECTIONS = [
  ["colour", "Colour"],
  ["type", "Type"],
  ["buttons", "Buttons"],
  ["inputs", "Inputs"],
  ["feedback", "Feedback"],
  ["data", "Data"],
  ["overlays", "Overlays"],
  ["cards", "Cards"],
] as const;

const SWATCH_GROUPS: { title: string; names: PfColorName[] }[] = [
  { title: "Surfaces", names: ["canvas", "surface", "surface-2", "border", "border-strong"] },
  { title: "Text", names: ["ink", "ink-muted", "ink-subtle"] },
  { title: "Brand", names: ["primary", "primary-hover", "primary-fg", "primary-soft", "accent", "accent-hover", "accent-fg", "accent-soft", "mint", "info"] },
  { title: "Status", names: ["warning", "warning-soft", "danger", "danger-soft", "ring"] },
];

/* ------------------------------------------------------------------ */

function Section({ id, title, lede, children }: { id: string; title: string; lede: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="pf-scroll-mt-24 pf-flex pf-flex-col pf-gap-6">
      <div className="pf-flex pf-flex-col pf-gap-1.5">
        <h2 id={`${id}-h`} className="pf-font-display pf-text-2xl pf-font-semibold pf-text-primary">
          {title}
        </h2>
        <p className="pf-max-w-2xl pf-text-sm pf-text-ink-muted">{lede}</p>
      </div>
      {children}
    </section>
  );
}

function Example({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <Card padding="sm" className="pf-flex pf-flex-col pf-gap-4">
      <p className="pf-text-[11px] pf-font-semibold pf-uppercase pf-tracking-[0.1em] pf-text-ink-subtle">{title}</p>
      <div className={cn("pf-flex pf-flex-col pf-gap-4", className)}>{children}</div>
    </Card>
  );
}

function Swatch({ name, hex }: { name: PfColorName; hex: string }) {
  return (
    <li className="pf-flex pf-items-center pf-gap-3">
      <span
        aria-hidden="true"
        className="pf-size-10 pf-shrink-0 pf-rounded pf-border pf-border-border"
        style={{ background: `rgb(var(--pf-${name}))` }}
      />
      <span className="pf-min-w-0">
        <span className="pf-block pf-break-all pf-font-mono pf-text-xs pf-leading-tight pf-text-ink">--pf-{name}</span>
        <span className="pf-block pf-font-mono pf-text-[11px] pf-uppercase pf-text-ink-subtle">{hex}</span>
      </span>
    </li>
  );
}

export interface DesignGalleryProps {
  initialTheme?: PfTheme;
}

/**
 * Every primitive in every state, on the live tokens. Mounted at `/design`
 * in the app; a host can mount it too to see exactly what it is getting.
 */
export function DesignGallery({ initialTheme = "light" }: DesignGalleryProps) {
  const [theme, setTheme] = React.useState<PfTheme>(initialTheme);
  const palette = theme === "dark" ? PF_DARK : PF_LIGHT;
  const [mix, setMix] = React.useState("conv");
  const [range, setRange] = React.useState("12");
  const [corr, setCorr] = React.useState(true);
  const [channel, setChannel] = React.useState<string | undefined>(undefined);

  return (
    <PfRoot theme={theme} className="pf-min-h-screen pf-bg-canvas pf-text-ink">
      <div className="pf-mx-auto pf-max-w-6xl pf-px-4 pf-py-8 md:pf-px-8 md:pf-py-12">
        <header className="pf-flex pf-flex-col pf-gap-6 pf-border-b pf-border-border pf-pb-8 md:pf-flex-row md:pf-items-end md:pf-justify-between">
          <div className="pf-flex pf-flex-col pf-gap-2">
            <p className="pf-text-[11px] pf-font-semibold pf-uppercase pf-tracking-[0.12em] pf-text-ink-subtle">@htl/proforma-ui · v0.1</p>
            <h1 className="pf-font-display pf-text-3xl pf-font-semibold pf-leading-tight pf-text-primary md:pf-text-4xl">ProFarmA design system</h1>
            <p className="pf-max-w-2xl pf-text-sm pf-text-ink-muted md:pf-text-base">
              The tokens and primitives the calculator, the recap and the recruit pages are built from. Navy for structure, one green for the
              gain, tabular numbers, 1px borders. Hosts restyle by overriding <code className="pf-font-mono pf-text-[0.9em]">--pf-*</code> tokens.
            </p>
          </div>
          <div className="pf-flex pf-items-center pf-gap-3">
            <span id="theme-label" className="pf-text-xs pf-font-medium pf-text-ink-muted">
              Theme
            </span>
            <Segmented
              aria-labelledby="theme-label"
              size="sm"
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
              value={theme}
              onValueChange={v => setTheme(v as PfTheme)}
            />
          </div>
        </header>

        <div className="pf-mt-8 pf-flex pf-flex-col pf-gap-12 lg:pf-flex-row lg:pf-gap-12">
          <nav aria-label="Sections" className="lg:pf-sticky lg:pf-top-6 lg:pf-w-40 lg:pf-shrink-0 lg:pf-self-start">
            <ul className="pf-flex pf-flex-wrap pf-gap-x-4 pf-gap-y-2 lg:pf-flex-col lg:pf-gap-1">
              {SECTIONS.map(([id, label]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="pf-inline-flex pf-h-8 pf-items-center pf-rounded pf-px-2 pf-text-sm pf-text-ink-muted pf-outline-none hover:pf-bg-surface hover:pf-text-ink focus-visible:pf-ring-2 focus-visible:pf-ring-ring"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <main className="pf-flex pf-min-w-0 pf-flex-1 pf-flex-col pf-gap-16">
            {/* ---------------------------------------------------------- */}
            <Section id="colour" title="Colour" lede="Hometown Lending's navy and green, a warm neutral scale, and two status colours. Every value is a CSS custom property; the hex shown is the token's current value in this theme.">
              <div className="pf-flex pf-flex-col pf-gap-4">
                {SWATCH_GROUPS.map(g => (
                  <Example key={g.title} title={g.title}>
                    <ul className="pf-grid pf-grid-cols-2 pf-gap-x-4 pf-gap-y-3 sm:pf-grid-cols-3 lg:pf-grid-cols-5">
                      {g.names.map(n => (
                        <Swatch key={n} name={n} hex={palette[n]} />
                      ))}
                    </ul>
                  </Example>
                ))}
              </div>
            </Section>

            {/* ---------------------------------------------------------- */}
            <Section id="type" title="Type" lede="Inter for everything, Playfair Display only for page titles and the recap headline. Numbers are always tabular so columns line up.">
              <Example title="Display">
                <p className="pf-font-display pf-text-3xl pf-font-semibold pf-leading-tight pf-text-primary md:pf-text-4xl">
                  At your current volume, Hometown Lending's split pays <span className="pf-text-accent">$192,000</span> more per year.
                </p>
                <p className="pf-text-sm pf-text-ink-muted">One sentence, one number. No “ceiling”, no “potential”.</p>
              </Example>
              <div className="pf-grid pf-gap-4 md:pf-grid-cols-2">
                <Example title="Scale">
                  <div className="pf-flex pf-flex-col pf-gap-3">
                    <p className="pf-text-2xl pf-font-semibold pf-text-ink">Section title · 24/600</p>
                    <p className="pf-text-lg pf-font-medium pf-text-ink">Card title · 18/500</p>
                    <p className="pf-text-base pf-text-ink">Body · 16/400 — the default on phones so inputs never zoom.</p>
                    <p className="pf-text-sm pf-text-ink-muted">Secondary · 14/400 in muted ink.</p>
                    <p className="pf-text-xs pf-text-ink-subtle">Caption · 12/400 in subtle ink.</p>
                    <p className="pf-text-[11px] pf-font-semibold pf-uppercase pf-tracking-[0.1em] pf-text-ink-subtle">Eyebrow · 11/600 · tracked</p>
                  </div>
                </Example>
                <Example title="Numbers">
                  <dl className="pf-grid pf-grid-cols-[auto_1fr] pf-gap-x-6 pf-gap-y-2 pf-text-sm">
                    <dt className="pf-text-ink-muted">Volume</dt>
                    <dd className="pf-text-right pf-tabular-nums">$48,000,000</dd>
                    <dt className="pf-text-ink-muted">Units</dt>
                    <dd className="pf-text-right pf-tabular-nums">160</dd>
                    <dt className="pf-text-ink-muted">Average loan</dt>
                    <dd className="pf-text-right pf-tabular-nums">$300,000</dd>
                    <dt className="pf-text-ink-muted">Comp</dt>
                    <dd className="pf-text-right pf-tabular-nums">225 bps</dd>
                  </dl>
                  <p className="pf-text-xs pf-text-ink-subtle">Right-aligned, same width per digit, decimals aligned by construction.</p>
                </Example>
              </div>
            </Section>

            {/* ---------------------------------------------------------- */}
            <Section id="buttons" title="Buttons" lede="Primary (navy) for the main action on a screen, accent (green) only for the action that moves a recruit forward — send, continue. Secondary and ghost for everything else.">
              <Example title="Variants × sizes">
                <div className="pf-flex pf-flex-wrap pf-items-center pf-gap-3">
                  <Button>Save pro forma</Button>
                  <Button variant="accent">
                    Send recap <Send aria-hidden="true" />
                  </Button>
                  <Button variant="secondary">Reset</Button>
                  <Button variant="ghost">Cancel</Button>
                  <Button variant="danger">
                    <Trash2 aria-hidden="true" /> Delete target
                  </Button>
                  <Button variant="link">View details</Button>
                </div>
                <div className="pf-flex pf-flex-wrap pf-items-center pf-gap-3">
                  <Button size="sm">Small</Button>
                  <Button size="md">Medium</Button>
                  <Button size="lg">Large</Button>
                  <Button size="icon" variant="secondary" aria-label="Search">
                    <Search aria-hidden="true" />
                  </Button>
                </div>
              </Example>
              <Example title="States">
                <div className="pf-flex pf-flex-wrap pf-items-center pf-gap-3">
                  <Button loading>Sending…</Button>
                  <Button variant="accent" loading>
                    Looking up
                  </Button>
                  <Button disabled>Disabled</Button>
                  <Button variant="secondary" disabled>
                    Disabled
                  </Button>
                  <Button variant="secondary" asChild>
                    <a href="#buttons">
                      As a link <ArrowRight aria-hidden="true" />
                    </a>
                  </Button>
                </div>
              </Example>
            </Section>

            {/* ---------------------------------------------------------- */}
            <Section id="inputs" title="Inputs" lede="Text fields are 16px on phones so iOS never zooms, 14px on desktop. Money and counts are right-aligned. Every control takes its label from <Field>, which also wires the hint and the error for screen readers.">
              <div className="pf-grid pf-gap-4 md:pf-grid-cols-2">
                <Example title="Text">
                  <Field label="NMLS number" hint="Digits only — e.g. 123456.">
                    <Input inputMode="numeric" placeholder="NMLS #" leading={<Search aria-hidden="true" />} />
                  </Field>
                  <Field label="Annual volume" hint="Shorthand works: 48m, 480k.">
                    <Input inputMode="decimal" defaultValue="48,000,000" align="right" leading="$" />
                  </Field>
                  <Field label="Current comp" error="Enter 3-digit BPS, e.g. 200.">
                    <Input inputMode="numeric" defaultValue="2.00%" align="right" trailing="bps" />
                  </Field>
                  <Field label="Disabled">
                    <Input disabled defaultValue="Locked by admin" />
                  </Field>
                  <div className="pf-flex pf-flex-col pf-gap-2">
                    <Input size="sm" placeholder="Small" />
                    <Input size="md" placeholder="Medium" />
                    <Input size="lg" placeholder="Large" leading={<Percent aria-hidden="true" />} />
                  </div>
                </Example>
                <Example title="Choice">
                  <Field label="Channel" hint="Broker or correspondent.">
                    <Select
                      value={channel}
                      onValueChange={setChannel}
                      placeholder="Choose a channel"
                      options={[
                        { value: "broker", label: "Broker" },
                        { value: "corr", label: "Correspondent" },
                        { value: "nonqm", label: "Non-QM", disabled: true },
                      ]}
                    />
                  </Field>
                  <Field label="Notes">
                    <Textarea placeholder="Anything the recruit mentioned on the call…" />
                  </Field>
                  <div className="pf-flex pf-flex-col pf-gap-3">
                    <div className="pf-flex pf-items-center pf-justify-between pf-gap-3">
                      <Label htmlFor="sw-corr">Include correspondent uplift</Label>
                      <Switch id="sw-corr" checked={corr} onCheckedChange={setCorr} />
                    </div>
                    <div className="pf-flex pf-items-center pf-justify-between pf-gap-3">
                      <Label htmlFor="sw-sm">Small switch</Label>
                      <Switch id="sw-sm" size="sm" defaultChecked />
                    </div>
                    <div className="pf-flex pf-items-center pf-justify-between pf-gap-3">
                      <Label htmlFor="sw-off" className="pf-text-ink-subtle">
                        Disabled
                      </Label>
                      <Switch id="sw-off" disabled />
                    </div>
                  </div>
                  <Separator />
                  <div className="pf-flex pf-flex-col pf-gap-3">
                    <div className="pf-flex pf-items-center pf-gap-2">
                      <Checkbox id="cb-1" defaultChecked />
                      <Label htmlFor="cb-1" className="pf-font-normal">
                        Email me a copy
                      </Label>
                    </div>
                    <div className="pf-flex pf-items-center pf-gap-2">
                      <Checkbox id="cb-2" checked="indeterminate" />
                      <Label htmlFor="cb-2" className="pf-font-normal">
                        Some of the team selected
                      </Label>
                    </div>
                    <div className="pf-flex pf-items-center pf-gap-2">
                      <Checkbox id="cb-3" disabled />
                      <Label htmlFor="cb-3" className="pf-font-normal pf-text-ink-subtle">
                        Disabled
                      </Label>
                    </div>
                  </div>
                </Example>
              </div>
              <div className="pf-grid pf-gap-4 md:pf-grid-cols-2">
                <Example title="Segmented">
                  <div className="pf-flex pf-flex-col pf-gap-2">
                    <span id="mix-label" className="pf-text-sm pf-font-medium">
                      Loan mix preset
                    </span>
                    <Segmented
                      aria-labelledby="mix-label"
                      fullWidth
                      value={mix}
                      onValueChange={setMix}
                      options={[
                        { value: "conv", label: "Conventional" },
                        { value: "gov", label: "Government" },
                        { value: "mixed", label: "Mixed" },
                      ]}
                    />
                  </div>
                  <div className="pf-flex pf-flex-col pf-gap-2">
                    <span id="range-label" className="pf-text-sm pf-font-medium">
                      Look-back (pills)
                    </span>
                    <Segmented
                      aria-labelledby="range-label"
                      variant="pills"
                      value={range}
                      onValueChange={setRange}
                      options={[
                        { value: "3", label: "3 mo" },
                        { value: "6", label: "6 mo" },
                        { value: "12", label: "12 mo" },
                        { value: "24", label: "24 mo" },
                        { value: "36", label: "36 mo", disabled: true },
                      ]}
                    />
                  </div>
                </Example>
                <Example title="Tabs">
                  <Tabs defaultValue="prod">
                    <TabsList>
                      <TabsTrigger value="prod">Production</TabsTrigger>
                      <TabsTrigger value="comp">Compensation</TabsTrigger>
                      <TabsTrigger value="team">Team</TabsTrigger>
                      <TabsTrigger value="off" disabled>
                        Archived
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent value="prod">
                      <p className="pf-text-sm pf-text-ink-muted">Trailing twelve months from RETR, annualized.</p>
                    </TabsContent>
                    <TabsContent value="comp">
                      <p className="pf-text-sm pf-text-ink-muted">Split tier, override, and the per-bucket comp.</p>
                    </TabsContent>
                    <TabsContent value="team">
                      <p className="pf-text-sm pf-text-ink-muted">Processors and assistants, with payroll.</p>
                    </TabsContent>
                  </Tabs>
                </Example>
              </div>
            </Section>

            {/* ---------------------------------------------------------- */}
            <Section id="feedback" title="Feedback" lede="Badges name a state, callouts explain one. Danger callouts announce themselves; the rest wait their turn.">
              <div className="pf-grid pf-gap-4 md:pf-grid-cols-2">
                <Example title="Badges">
                  <div className="pf-flex pf-flex-wrap pf-gap-2">
                    <Badge>Draft</Badge>
                    <Badge tone="primary">Target</Badge>
                    <Badge tone="accent">Signed</Badge>
                    <Badge tone="info">Contacted</Badge>
                    <Badge tone="warning">Consent expiring</Badge>
                    <Badge tone="danger">Unsubscribed</Badge>
                  </div>
                  <div className="pf-flex pf-flex-wrap pf-gap-2">
                    <Badge variant="solid">Draft</Badge>
                    <Badge variant="solid" tone="primary">
                      Target
                    </Badge>
                    <Badge variant="solid" tone="accent">
                      Signed
                    </Badge>
                    <Badge variant="solid" tone="warning">
                      Expiring
                    </Badge>
                    <Badge variant="solid" tone="danger">
                      Suppressed
                    </Badge>
                  </div>
                  <div className="pf-flex pf-flex-wrap pf-gap-2">
                    <Badge variant="outline">Draft</Badge>
                    <Badge variant="outline" tone="primary">
                      Tier 3
                    </Badge>
                    <Badge variant="outline" tone="accent" size="sm">
                      HTL5 claimed
                    </Badge>
                    <Badge variant="outline" tone="danger" size="sm">
                      Bounced
                    </Badge>
                  </div>
                </Example>
                <Example title="Loading">
                  <div className="pf-flex pf-items-center pf-gap-4">
                    <Spinner size="sm" />
                    <Spinner size="md" />
                    <Spinner size="lg" />
                    <span className="pf-text-sm pf-text-ink-muted">Looking up NMLS 123456…</span>
                  </div>
                  <div className="pf-flex pf-flex-col pf-gap-3">
                    <Skeleton className="pf-h-4 pf-w-1/3" />
                    <Skeleton className="pf-h-8 pf-w-2/3" />
                    <div className="pf-grid pf-grid-cols-3 pf-gap-3">
                      <Skeleton className="pf-h-16" />
                      <Skeleton className="pf-h-16" />
                      <Skeleton className="pf-h-16" />
                    </div>
                  </div>
                </Example>
              </div>
              <Example title="Callouts">
                <Callout tone="info" title="Working locally">
                  Supabase isn't configured, so nothing you enter is saved to the team.
                </Callout>
                <Callout tone="success">Recap sent to the recruit. A copy is in Sent emails.</Callout>
                <Callout tone="warning" title="Broker cap" action={<Button size="sm" variant="secondary">Undo</Button>}>
                  Broker comp is capped at 2.75%; the value was clamped.
                </Callout>
                <Callout tone="danger" title="Lookup failed">
                  RETR returned 401. The credential needs to be rotated by the owner.
                </Callout>
                <Callout tone="neutral" icon={null}>
                  Figures are projections based on the volume entered and are not an offer of employment.
                </Callout>
              </Example>
            </Section>

            {/* ---------------------------------------------------------- */}
            <Section id="data" title="Data" lede="The ledger is the hero: Metric · Today · At Hometown · Difference, with the Difference column bold and one accent number per screen. Stats carry the same discipline.">
              <Example title="Stats">
                <div className="pf-grid pf-grid-cols-2 pf-gap-6 md:pf-grid-cols-4">
                  <Stat label="Annual volume" value="$48.0M" sub="Trailing 12 months" />
                  <Stat label="Units" value="160" delta={{ value: "+12 vs prior", tone: "up" }} />
                  <Stat label="Avg loan" value="$300k" delta={{ value: "−$4k", tone: "down" }} />
                  <Stat label="Pull-through" value="72%" delta={{ value: "No change", tone: "flat" }} />
                </div>
                <Separator />
                <div className="pf-flex pf-flex-wrap pf-items-end pf-justify-between pf-gap-6">
                  <Stat size="lg" emphasis label="More per year at Hometown" value="+$192,000" sub="Same volume, 225 bps vs 185" />
                  <Stat size="lg" align="right" label="Annual comp at HTL" value="$1,080,000" />
                </div>
              </Example>
              <Example title="Ledger">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeader>Metric</TableHeader>
                      <TableHeader numeric>Today</TableHeader>
                      <TableHeader numeric>At Hometown</TableHeader>
                      <TableHeader numeric emphasis>
                        Difference
                      </TableHeader>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {LEDGER.map(r => (
                      <TableRow key={r.metric}>
                        <TableCell className="pf-text-ink-muted">{r.metric}</TableCell>
                        <TableCell numeric>{r.today}</TableCell>
                        <TableCell numeric>{r.htl}</TableCell>
                        <TableCell numeric emphasis className={r.diff.startsWith("+") ? "pf-text-accent" : "pf-text-ink-subtle"}>
                          {r.diff}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFoot>
                    <TableRow>
                      <TableCell>Per year, same volume</TableCell>
                      <TableCell numeric>$888,000</TableCell>
                      <TableCell numeric>$1,080,000</TableCell>
                      <TableCell numeric className="pf-text-accent">
                        +$192,000
                      </TableCell>
                    </TableRow>
                  </TableFoot>
                </Table>
              </Example>
              <Example title="Compact table with a selected row">
                <Table density="compact">
                  <TableHead>
                    <TableRow>
                      <TableHeader>Annual volume</TableHeader>
                      <TableHeader numeric>LO split</TableHeader>
                      <TableHeader numeric>HTL split</TableHeader>
                      <TableHeader />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {TIERS.map(t => (
                      <TableRow key={t.range} selected={t.current}>
                        <TableCell>{t.range}</TableCell>
                        <TableCell numeric emphasis={t.current}>
                          {t.lo}
                        </TableCell>
                        <TableCell numeric>{t.htl}</TableCell>
                        <TableCell className="pf-text-right">{t.current ? <Badge tone="primary" size="sm">Current tier</Badge> : null}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Example>
            </Section>

            {/* ---------------------------------------------------------- */}
            <Section id="overlays" title="Overlays" lede="Dialogs for forms, alert dialogs for the irreversible, tooltips for hints that are nice to have. All three are portalled and carry the theme with them.">
              <Example title="Dialog · AlertDialog · Tooltip">
                <div className="pf-flex pf-flex-wrap pf-items-center pf-gap-3">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="secondary">
                        <Mail aria-hidden="true" /> Send recap…
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Send the recap</DialogTitle>
                        <DialogDescription>Goes from the recruiting mailbox with the compliance footer. Nothing is sent until you confirm.</DialogDescription>
                      </DialogHeader>
                      <DialogBody className="pf-flex pf-flex-col pf-gap-4">
                        <Field label="Recruit's email" required>
                          <Input type="email" placeholder="name@example.com" leading={<Mail aria-hidden="true" />} />
                        </Field>
                        <Field label="Note" hint="Optional. Appears above the ledger.">
                          <Textarea rows={2} placeholder="Great talking today…" />
                        </Field>
                      </DialogBody>
                      <DialogFooter>
                        <DialogClose asChild>
                          <Button variant="ghost">Cancel</Button>
                        </DialogClose>
                        <Button variant="accent">
                          Send <Send aria-hidden="true" />
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="danger">
                        <Trash2 aria-hidden="true" /> Remove target
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove this target?</AlertDialogTitle>
                        <AlertDialogDescription>Their stage history goes with them. Sent recaps stay in the log.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogBody className="pf-pt-0">
                        <p className="pf-text-sm pf-text-ink-muted">NMLS 123456 · Jane Example · Dallas, TX</p>
                      </AlertDialogBody>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep</AlertDialogCancel>
                        <AlertDialogAction>Remove</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>

                  <Tooltip content="Basis points: 100 bps = 1.00% of loan volume.">
                    <Button variant="ghost" size="icon" aria-label="What are BPS?">
                      <DollarSign aria-hidden="true" />
                    </Button>
                  </Tooltip>
                </div>
              </Example>
            </Section>

            {/* ---------------------------------------------------------- */}
            <Section id="cards" title="Cards" lede="One surface, one border, one shadow. The navy card is reserved for the comparison hero so it stays the only dark thing on the page.">
              <div className="pf-grid pf-gap-4 md:pf-grid-cols-2">
                <Card>
                  <CardHeader eyebrow="Production" title="Trailing 12 months" description="From RETR, annualized." action={<Badge tone="accent">Live</Badge>} />
                  <CardBody>
                    <div className="pf-grid pf-grid-cols-2 pf-gap-4">
                      <Stat label="Volume" value="$48.0M" />
                      <Stat label="Units" value="160" align="right" />
                    </div>
                  </CardBody>
                  <CardFooter>
                    <Button variant="ghost" size="sm">
                      Edit
                    </Button>
                    <Button size="sm">Apply</Button>
                  </CardFooter>
                </Card>
                <Card variant="subtle">
                  <CardHeader title="Subtle" description="For secondary groupings inside a page, or a settings block." />
                  <CardBody>
                    <div className="pf-flex pf-items-center pf-justify-between pf-gap-3">
                      <Label htmlFor="sw-card" className="pf-font-normal">
                        Payroll included
                      </Label>
                      <Switch id="sw-card" defaultChecked />
                    </div>
                  </CardBody>
                </Card>
                <Card variant="primary" className="md:pf-col-span-2">
                  <CardHeader eyebrow="At your current volume" title="Hometown Lending's split pays $192,000 more per year." description="Same $48M, 225 bps instead of 185. Figures are projections, not an offer." />
                  <CardBody>
                    <div className="pf-grid pf-grid-cols-2 pf-gap-6 md:pf-grid-cols-4">
                      <Stat label="Today" value="$888,000" />
                      <Stat label="At Hometown" value="$1,080,000" />
                      <Stat label="Difference" value="+$192,000" emphasis />
                      <Stat label="Per month" value="+$16,000" emphasis />
                    </div>
                  </CardBody>
                </Card>
              </div>
            </Section>
          </main>
        </div>

        <footer className="pf-mt-16 pf-border-t pf-border-border pf-pt-6 pf-text-xs pf-text-ink-subtle">
          Tokens: <code className="pf-font-mono">packages/proforma-ui/src/tokens.css</code> · Preset: <code className="pf-font-mono">tailwind.preset.ts</code> · The
          recap email reads the same hex values; a test fails if they drift.
        </footer>
      </div>
    </PfRoot>
  );
}
