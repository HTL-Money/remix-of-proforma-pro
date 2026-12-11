// The admin recruiting board: four numbers, the drag-and-drop stage columns,
// the stage distribution and the recent-activity feed. Shared team view.
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MoreHorizontal } from "lucide-react";
import { Badge, Button, Callout, Card, CardBody, CardHeader, Menu, Spinner, Stat, type BadgeTone } from "@htl/proforma-ui";
import { PageHeader } from "@/components/PageHeader";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { fmtUSD } from "@/lib/proforma";
import { isCloudConfigured } from "@/lib/retrReportStore";
import {
  ALL_STAGES, ActivityItem, STAGES, StageKey, TargetWithStage,
  groupByStage, listPipeline, loadActivity, pipelineStats, setStage, stageLabel,
} from "@/lib/pipeline";
import { requireSupabase } from "@/lib/supabaseClient";

const PAGE = "mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10";
const EYEBROW = "text-2xs font-semibold uppercase tracking-[0.12em] text-pf-ink-subtle";

/** Signed and lost are the two outcomes; every stage in between is neutral. */
const stageTone = (stage: StageKey): BadgeTone => (stage === "signed" ? "primary" : stage === "lost" ? "danger" : "neutral");

const Dashboard = () => {
  const navigate = useNavigate();
  const configured = isCloudConfigured();
  const [rows, setRows] = useState<TargetWithStage[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [emailCount, setEmailCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [dragNmls, setDragNmls] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<StageKey | null>(null);

  const refresh = async () => {
    if (!configured) { setLoading(false); return; }
    setLoading(true);
    try {
      const sb = requireSupabase();
      const [pipeline, feed, emails] = await Promise.all([
        listPipeline(),
        loadActivity().catch(() => [] as ActivityItem[]),
        sb.from("recap_emails").select("id", { count: "exact", head: true }),
      ]);
      setRows(pipeline);
      setActivity(feed);
      // A failed count query resolves with { count: null, error } rather than
      // throwing — keep the "—" unknown state instead of a confident 0.
      setEmailCount(emails.error ? null : emails.count ?? 0);
    } catch (e) {
      toast({ title: "Couldn't load the dashboard", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); }, []); // eslint-disable-line

  const stats = useMemo(() => pipelineStats(rows), [rows]);
  const groups = useMemo(() => groupByStage(rows), [rows]);
  const maxStageCount = useMemo(
    () => Math.max(1, ...STAGES.map(s => groups[s.key].length)),
    [groups],
  );

  const move = async (t: TargetWithStage, to: StageKey) => {
    if (t.stage === to) return;
    setRows(rs => rs.map(r => (r.nmls === t.nmls ? { ...r, stage: to } : r))); // optimistic
    try {
      await setStage(t.nmls, to, t.stage);
      setActivity(a => [{ kind: "stage" as const, at: new Date().toISOString(), text: `NMLS ${t.nmls} moved ${stageLabel(t.stage)} → ${stageLabel(to)}` }, ...a].slice(0, 15));
    } catch (e) {
      // Revert only this card — a snapshot restore would also undo other
      // moves that succeeded while this request was in flight.
      setRows(rs => rs.map(r => (r.nmls === t.nmls ? { ...r, stage: t.stage } : r)));
      toast({ title: "Couldn't move recruit", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    }
  };

  const header = (
    <PageHeader
      eyebrow="Recruiting"
      title="Dashboard"
      description="Every recruit on the list by stage, with what the team has sent and moved lately."
    />
  );

  if (!configured) {
    return (
      <div className={PAGE}>
        {header}
        <Callout tone="neutral">
          Supabase isn't configured, so the dashboard is unavailable. Add credentials to <code>.env</code> to enable it.
        </Callout>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      {header}

      {/* The four numbers. "Signed" is the one highlighted figure on the page. */}
      <Card>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
          <Stat label="Pipeline volume" value={fmtUSD(stats.pipelineVolume, { compact: true })} sub={`${stats.activeCount} recruit${stats.activeCount === 1 ? "" : "s"} in play`} />
          <Stat label="Recruits in play" value={String(stats.activeCount)} sub={`${rows.length} total on the list`} />
          <Stat label="Pro formas sent" value={emailCount == null ? "—" : String(emailCount)} sub="recap emails delivered" />
          <Stat label="Signed" value={String(stats.signedCount)} sub={`${Math.round(stats.conversionRate * 100)}% conversion · ${fmtUSD(stats.signedVolume, { compact: true })} volume`} emphasis />
        </div>
      </Card>

      {/* Pipeline board */}
      <section className="flex flex-col gap-2">
        <h2 className={EYEBROW}>Pipeline</h2>
        {loading ? (
          <Card className="flex justify-center py-10">
            <Spinner label="Loading the pipeline" />
          </Card>
        ) : rows.length === 0 ? (
          <Callout tone="neutral">
            No recruits yet — import your target list on the Targets page and everyone appears here in the “Target” stage.
          </Callout>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div className="flex min-w-max gap-3">
              {ALL_STAGES.map(stage => (
                <Card
                  key={stage.key}
                  variant="subtle"
                  padding="sm"
                  data-stage={stage.key}
                  onDragOver={e => { e.preventDefault(); setOverStage(stage.key); }}
                  onDragLeave={() => setOverStage(s => (s === stage.key ? null : s))}
                  onDrop={e => {
                    e.preventDefault();
                    setOverStage(null);
                    const nmls = e.dataTransfer.getData("text/nmls") || dragNmls;
                    const t = rows.find(r => r.nmls === nmls);
                    if (t) move(t, stage.key);
                    setDragNmls(null);
                  }}
                  className={cn(
                    "flex max-h-[32rem] w-64 min-w-[16rem] shrink-0 flex-col",
                    overStage === stage.key && "ring-2 ring-pf-accent",
                    stage.key === "lost" && "opacity-75",
                  )}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-pf-border pb-2">
                    <h3 className={EYEBROW}>{stage.label}</h3>
                    <span className="text-xs font-semibold tabular-nums text-pf-ink-muted">{groups[stage.key].length}</span>
                  </div>
                  <div className="-mx-1 mt-2 flex flex-col gap-2 overflow-y-auto px-1 pb-1">
                    {groups[stage.key].map(t => {
                      const name = t.name || `NMLS ${t.nmls}`;
                      return (
                        <Card
                          key={t.nmls}
                          padding="sm"
                          draggable
                          onDragStart={e => { setDragNmls(t.nmls); e.dataTransfer.setData("text/nmls", t.nmls); e.dataTransfer.effectAllowed = "move"; }}
                          onDragEnd={() => setDragNmls(null)}
                          className="flex cursor-grab flex-col gap-1 active:cursor-grabbing"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="min-w-0 text-sm font-semibold leading-tight text-pf-ink">{name}</p>
                            <Menu
                              trigger={
                                <Button variant="ghost" size="icon" aria-label={`Actions for ${name}`} className="-my-2 -mr-2 shrink-0">
                                  <MoreHorizontal aria-hidden="true" />
                                </Button>
                              }
                              items={[
                                ...ALL_STAGES.filter(s => s.key !== t.stage).map(s => ({
                                  label: `Move to ${s.label}`,
                                  onSelect: () => move(t, s.key),
                                  danger: s.key === "lost",
                                })),
                                { label: "Open pro forma", onSelect: () => navigate(`/calculator?nmls=${t.nmls}`) },
                              ]}
                            />
                          </div>
                          <p className="text-xs text-pf-ink-muted">
                            {t.annualVolume ? fmtUSD(t.annualVolume, { compact: true }) : "—"}
                            {t.city ? ` · ${t.city}${t.state ? `, ${t.state}` : ""}` : ""}
                          </p>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-2xs tabular-nums text-pf-ink-subtle">NMLS {t.nmls}</p>
                            <Badge tone={stageTone(t.stage)}>{stage.label}</Badge>
                          </div>
                        </Card>
                      );
                    })}
                    {groups[stage.key].length === 0 && (
                      <p className="py-4 text-center text-xs text-pf-ink-subtle">Drop a card here</p>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Stage distribution + activity feed */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card as="section">
          <CardHeader title="Recruits by stage" />
          <CardBody>
            <div className="flex flex-col gap-2" role="img" aria-label={`Recruits by stage: ${STAGES.map(s => `${s.label} ${groups[s.key].length}`).join(", ")}`}>
              {STAGES.map(s => (
                <div key={s.key} className="flex items-center gap-2">
                  <span className="w-28 shrink-0 text-xs text-pf-ink-muted">{s.label}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-sm bg-pf-surface-2">
                    <div
                      className="h-full rounded-sm bg-pf-primary"
                      style={{ width: `${Math.max(groups[s.key].length === 0 ? 0 : 4, (groups[s.key].length / maxStageCount) * 100)}%` }}
                    />
                  </div>
                  <span className="w-6 text-right text-xs font-semibold tabular-nums text-pf-ink">{groups[s.key].length}</span>
                </div>
              ))}
            </div>
            {stats.lostCount > 0 && (
              <p className="text-xs text-pf-ink-subtle">{stats.lostCount} marked lost (not shown in funnel).</p>
            )}
          </CardBody>
        </Card>

        <Card as="section">
          <CardHeader title="Recent activity" />
          <CardBody>
            {activity.length === 0 ? (
              <p className="text-sm text-pf-ink-muted">Activity shows up here as your team saves pro formas, sends recaps, and moves recruits.</p>
            ) : (
              <ul className="divide-y divide-pf-border">
                {activity.map((a, i) => (
                  <li key={i} className="flex flex-col gap-0.5 py-2 text-sm first:pt-0 last:pb-0">
                    <span className="text-pf-ink">{a.text}</span>
                    <span className="text-2xs tabular-nums text-pf-ink-subtle">{new Date(a.at).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
