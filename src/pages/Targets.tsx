import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, FileText, Search, Trash2, Upload } from "lucide-react";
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
  Badge,
  Button,
  Callout,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  Select,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@htl/proforma-ui";
import { PageHeader } from "@/components/PageHeader";
import { toast } from "@/hooks/use-toast";
import { fmtUSD, fmtNum } from "@/lib/proforma";
import { cn } from "@/lib/utils";
import { parseTargetsCsv, CsvParseResult } from "@/lib/csv";
import { Target, listTargets, importTargets, deleteTarget, listNmlsWithReports } from "@/lib/targetStore";
import { isCloudConfigured } from "@/lib/retrReportStore";

const MIN_VOLUME_OPTIONS = [
  { label: "All volumes", value: "0" },
  { label: "$5M+", value: "5000000" },
  { label: "$10M+", value: "10000000" },
];

const Targets = () => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [targets, setTargets] = useState<Target[]>([]);
  const [withReports, setWithReports] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<CsvParseResult | null>(null);
  const [search, setSearch] = useState("");
  const [minVolume, setMinVolume] = useState("0");
  // Delete asks first: the target waiting in the confirmation dialog.
  const [pendingDelete, setPendingDelete] = useState<Target | null>(null);
  const [removing, setRemoving] = useState(false);

  const configured = isCloudConfigured();

  const refresh = async () => {
    if (!configured) return;
    setLoading(true);
    try {
      const [rows, reports] = await Promise.all([listTargets(), listNmlsWithReports()]);
      setTargets(rows);
      setWithReports(reports);
    } catch (e) {
      toast({ title: "Couldn't load targets", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); }, []); // eslint-disable-line

  const handleFile = async (file: File) => {
    const text = await file.text();
    const result = parseTargetsCsv(text);
    setPreview(result);
    if (result.rows.length === 0) {
      toast({ title: "Nothing to import", description: result.warnings[0] ?? "No valid rows found.", variant: "destructive" });
    }
  };

  const runImport = async () => {
    if (!preview || preview.rows.length === 0) return;
    setBusy(true);
    try {
      const n = await importTargets(preview.rows);
      toast({ title: "Import complete", description: `${n} target${n === 1 ? "" : "s"} saved.` });
      setPreview(null);
      refresh();
    } catch (e) {
      toast({ title: "Import failed", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (nmls: string) => {
    setRemoving(true);
    try {
      await deleteTarget(nmls);
      setTargets(ts => ts.filter(t => t.nmls !== nmls));
    } catch (e) {
      toast({ title: "Delete failed", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setRemoving(false);
      setPendingDelete(null);
    }
  };

  const filtered = useMemo(() => {
    const min = Number(minVolume);
    const q = search.trim().toLowerCase();
    return targets.filter(t =>
      t.annualVolume >= min &&
      (q === "" || (t.name ?? "").toLowerCase().includes(q) || t.nmls.includes(q) || (t.city ?? "").toLowerCase().includes(q))
    );
  }, [targets, minVolume, search]);

  const location = (t: Target) => [t.city, t.state].filter(Boolean).join(", ") || "—";

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <PageHeader
        eyebrow="Recruiting"
        title="Target loan officers"
        description="Your recruiting list: import a CSV, then open a pro forma for any LO."
      />

      {!configured ? (
        <Card>
          <p className="text-sm text-pf-ink-muted">
            Supabase isn't configured, so the target list is unavailable. Add credentials to <code>.env</code> to enable it.
          </p>
        </Card>
      ) : (
        <>
          {/* Import */}
          <Card as="section">
            <CardHeader
              title="Import a CSV list"
              description="Columns: NMLS, Name, City, State, Annual Volume, Files. Re-importing an NMLS updates its row."
            />
            <CardBody>
              <div
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files?.[0]; if (f) handleFile(f); }}
                onClick={() => inputRef.current?.click()}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed px-4 py-4 cursor-pointer transition-colors",
                  dragging ? "border-pf-primary bg-pf-primary-soft" : "border-pf-border-strong bg-pf-surface-2 hover:border-pf-primary",
                )}
              >
                <p className="flex min-w-0 items-center gap-2 text-sm text-pf-ink">
                  <Upload className="h-4 w-4 shrink-0 text-pf-ink-subtle" aria-hidden="true" />
                  <span>Drop a CSV here, or browse for one.</span>
                </p>
                <Button type="button" variant="secondary" size="sm"><FileText aria-hidden="true" /> Browse</Button>
                <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" aria-label="CSV file"
                  onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
              </div>

              {preview && (
                <div className="flex flex-col gap-3">
                  {preview.rows.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      <span className="inline-flex items-center gap-1.5 text-pf-ink">
                        <CheckCircle2 className="h-4 w-4 text-pf-ink-subtle" aria-hidden="true" />
                        {preview.rows.length} row{preview.rows.length === 1 ? "" : "s"} ready
                      </span>
                      <Button size="sm" variant="accent" onClick={runImport} loading={busy}>
                        Import {preview.rows.length}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setPreview(null)} disabled={busy}>Cancel</Button>
                    </div>
                  )}
                  {preview.warnings.length > 0 && (
                    <Callout tone="warning">
                      <ul className="flex max-h-32 flex-col gap-0.5 overflow-y-auto text-xs">
                        {preview.warnings.map((w, i) => <li key={i}>{w}</li>)}
                      </ul>
                    </Callout>
                  )}
                </div>
              )}
            </CardBody>
          </Card>

          {/* Table */}
          <Card as="section">
            <CardHeader title="Target list" description={`${filtered.length} of ${targets.length} shown`} />
            <CardBody>
              <div className="flex flex-wrap items-end gap-3">
                <Field label="Search" className="min-w-[220px] flex-1 sm:max-w-sm">
                  <Input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Name, NMLS, or city"
                    leading={<Search aria-hidden="true" />}
                  />
                </Field>
                <Field label="Minimum volume" className="w-full sm:w-44">
                  <Select options={MIN_VOLUME_OPTIONS} value={minVolume} onValueChange={setMinVolume} />
                </Field>
              </div>

              {loading ? (
                <div className="flex justify-center py-10">
                  <Spinner label="Loading targets" />
                </div>
              ) : filtered.length === 0 ? (
                <p className="py-8 text-center text-sm text-pf-ink-muted">
                  {targets.length === 0 ? "No targets yet. Import a CSV above to get started." : "No targets match your filters."}
                </p>
              ) : (
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeader>Loan officer</TableHeader>
                      <TableHeader>NMLS</TableHeader>
                      <TableHeader>Location</TableHeader>
                      <TableHeader numeric emphasis>Annual volume</TableHeader>
                      <TableHeader numeric>Files</TableHeader>
                      <TableHeader>RETR</TableHeader>
                      <TableHeader><span className="sr-only">Actions</span></TableHeader>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filtered.map(t => (
                      <TableRow key={t.nmls}>
                        <TableCell className="font-medium">{t.name || "—"}</TableCell>
                        <TableCell className="tabular-nums text-pf-ink-muted">{t.nmls}</TableCell>
                        <TableCell className="text-pf-ink-muted">{location(t)}</TableCell>
                        <TableCell numeric emphasis>{t.annualVolume ? fmtUSD(t.annualVolume, { compact: true }) : "—"}</TableCell>
                        <TableCell numeric>{t.annualFiles ? fmtNum(t.annualFiles) : "—"}</TableCell>
                        <TableCell>
                          {withReports.has(t.nmls)
                            ? <Badge tone="primary">On file</Badge>
                            : <span className="text-pf-ink-subtle">—</span>}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                            <Link
                              to={`/calculator?nmls=${t.nmls}`}
                              className="text-sm font-medium text-pf-primary underline-offset-4 hover:underline"
                            >
                              Open in calculator
                            </Link>
                            <Button
                              size="icon"
                              variant="ghost"
                              disabled={removing}
                              onClick={() => setPendingDelete(t)}
                              aria-label={`Delete ${t.name || `NMLS ${t.nmls}`}`}
                            >
                              <Trash2 aria-hidden="true" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardBody>
          </Card>
        </>
      )}

      {pendingDelete ? (
        <AlertDialog open onOpenChange={o => { if (!o && !removing) setPendingDelete(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove this target?</AlertDialogTitle>
              <AlertDialogDescription>They leave the target list and the pipeline. Pro formas, sent recaps and stage history stay on record.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogBody>
              <p className="text-sm text-pf-ink-muted">
                NMLS {pendingDelete.nmls}
                {pendingDelete.name ? ` · ${pendingDelete.name}` : ""}
                {location(pendingDelete) !== "—" ? ` · ${location(pendingDelete)}` : ""}
              </p>
            </AlertDialogBody>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={removing}>Keep</AlertDialogCancel>
              <AlertDialogAction loading={removing} onClick={e => { e.preventDefault(); void remove(pendingDelete.nmls); }}>
                Remove
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  );
};

export default Targets;
