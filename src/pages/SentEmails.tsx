// Read-only history of every recap email sent, from the recap_emails audit
// table (written by the send-recap edge function with the service role).
import { useEffect, useState } from "react";
import { ImageIcon, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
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
import { deleteRecapEmail } from "@/lib/proformaStore";
import { isCloudConfigured } from "@/lib/retrReportStore";
import { requireSupabase } from "@/lib/supabaseClient";

interface SentEmail {
  id: string;
  sentTo: string;
  savedName: string | null;
  loName: string | null;
  hadChart: boolean;
  at: string;
}

const SentEmails = () => {
  const configured = isCloudConfigured();
  const [rows, setRows] = useState<SentEmail[]>([]);
  const [loading, setLoading] = useState(true);
  // Delete behind a confirmation. This page is already admin-only by route,
  // so no isAdmin check here.
  const [pendingDelete, setPendingDelete] = useState<SentEmail | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async (row: SentEmail) => {
    setDeleting(true);
    try {
      await deleteRecapEmail(row.id);
      setRows(rs => rs.filter(r => r.id !== row.id));
      toast({ title: "Deleted", description: `Record of the email to ${row.sentTo} was removed.` });
    } catch (e) {
      toast({ title: "Couldn't delete", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  useEffect(() => {
    if (!configured) { setLoading(false); return; }
    (async () => {
      try {
        const sb = requireSupabase();
        const { data, error } = await sb
          .from("recap_emails")
          .select("id, sent_to, payload, created_at")
          .order("created_at", { ascending: false })
          .limit(200);
        if (error) throw new Error(error.message);
        setRows((data ?? []).map((r: Record<string, unknown>) => {
          const p = (r.payload ?? {}) as { savedName?: string; loName?: string; chart?: unknown };
          return {
            id: String(r.id),
            sentTo: String(r.sent_to),
            savedName: p.savedName ?? null,
            loName: p.loName || null,
            hadChart: p.chart != null,
            at: String(r.created_at),
          };
        }));
      } catch (e) {
        toast({ title: "Couldn't load sent emails", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
      } finally {
        setLoading(false);
      }
    })();
  }, [configured]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <PageHeader eyebrow="Admin" title="Sent emails" description="Every pro forma recap the team has emailed." />

      {!configured ? (
        <Callout tone="neutral">Supabase isn't configured, so email history is unavailable.</Callout>
      ) : (
        <Card>
          {loading ? (
            <div className="flex justify-center py-10">
              <Spinner label="Loading sent emails" />
            </div>
          ) : rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-pf-ink-muted">No recap emails sent yet.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeader>Sent to</TableHeader>
                  <TableHeader>Pro forma</TableHeader>
                  <TableHeader>Loan officer</TableHeader>
                  <TableHeader>Chart</TableHeader>
                  <TableHeader numeric>When</TableHeader>
                  <TableHeader aria-label="Actions" />
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium text-pf-ink">{r.sentTo}</TableCell>
                    <TableCell>{r.savedName ?? "—"}</TableCell>
                    <TableCell className="text-pf-ink-muted">{r.loName ?? "—"}</TableCell>
                    <TableCell>
                      {r.hadChart ? (
                        <Badge tone="primary">
                          <ImageIcon className="h-3 w-3" aria-hidden="true" /> Inline
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Text</Badge>
                      )}
                    </TableCell>
                    <TableCell numeric className="text-pf-ink-muted">{new Date(r.at).toLocaleString()}</TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={deleting}
                        onClick={() => setPendingDelete(r)}
                        aria-label={`Delete record of email to ${r.sentTo}`}
                      >
                        <Trash2 className="text-pf-danger" aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}

      {/* One confirmation for the whole list; the row to delete is held in state. */}
      <AlertDialog open={pendingDelete !== null} onOpenChange={o => { if (!o && !deleting) setPendingDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this record?</AlertDialogTitle>
            <AlertDialogDescription>
              The record of the email to {pendingDelete?.sentTo} is removed from the history. The email itself was already delivered.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              loading={deleting}
              onClick={e => {
                // Keep the dialog open (and its button busy) until the delete settles.
                e.preventDefault();
                if (pendingDelete) void handleDelete(pendingDelete);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SentEmails;
