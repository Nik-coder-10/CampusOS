"use client";
import { apiFetch } from "@/lib/client/api";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, ShieldAlert } from "lucide-react";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@campusos/ui";
import { StatusMessage, inputClass, type FormStatus } from "./status-message";
import type { Assignment, DocumentAsset, SubmissionPreparation, SubmissionState } from "@campusos/shared-types";

interface JoinedPreparation extends SubmissionPreparation {
  assignment: Assignment | null;
  document: DocumentAsset | null;
}

const STEP_LABEL: Record<SubmissionState, string> = {
  preparing: "1 · Prepared locally",
  validated: "2 · Constraints checked",
  compressed: "3 · Optimized copy ready",
  ready: "4 · Ready for manual ERP submission",
  confirmed: "5 · Student-recorded ERP receipt",
};

export function SubmissionWorkflow({
  assignments,
  documents,
  preparations,
}: {
  assignments: Assignment[];
  documents: DocumentAsset[];
  preparations: JoinedPreparation[];
}) {
  const router = useRouter();
  const [status, setStatus] = useState<FormStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [assignmentId, setAssignmentId] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [receipt, setReceipt] = useState({ id: "", confirmation: "", submittedAt: "" });

  const usableAssignments = assignments.filter((item) => item.status !== "graded");
  const usableDocuments = documents.filter((item) => item.state === "validated" || item.state === "processed");

  async function action(id: string, name: string) {
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch("/api/submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: name }),
      });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Action failed");
      setStatus({ type: "success", message: `Step '${name}' completed.` });
      router.refresh();
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Action failed" });
    } finally {
      setBusy(false);
    }
  }

  async function prepare() {
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentId, documentId }),
      });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not prepare submission");
      setStatus({ type: "success", message: "Preparation created. Nothing has been submitted to the ERP." });
      router.refresh();
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Could not prepare submission" });
    } finally {
      setBusy(false);
    }
  }

  async function confirmReceipt() {
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch("/api/submissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: receipt.id,
          action: "confirm",
          confirmation: receipt.confirmation,
          submittedAt: new Date(receipt.submittedAt).toISOString(),
        }),
      });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not record receipt");
      setStatus({ type: "success", message: "Student-entered ERP receipt recorded. CampusOS did not submit anything." });
      setReceipt({ id: "", confirmation: "", submittedAt: "" });
      router.refresh();
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Could not record receipt" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/[0.06] px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
        <p><span className="font-medium text-foreground">Preparation is not submission.</span> Uploading or compressing a file in CampusOS never submits it to JECRC. You must submit manually through the official ERP, then record the confirmation yourself.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Start a preparation</CardTitle><CardDescription>Select an assignment and a validated PDF.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <select className={inputClass} value={assignmentId} onChange={(e) => setAssignmentId(e.target.value)}>
              <option value="">Select assignment…</option>
              {usableAssignments.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
            <select className={inputClass} value={documentId} onChange={(e) => setDocumentId(e.target.value)}>
              <option value="">Select document…</option>
              {usableDocuments.map((item) => <option key={item.id} value={item.id}>{item.originalName}</option>)}
            </select>
          </div>
          <Button onClick={prepare} disabled={busy || !assignmentId || !documentId}>Prepare submission</Button>
          <StatusMessage status={status} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Preparation history</CardTitle><CardDescription>{preparations.length} locally prepared workflows</CardDescription></CardHeader>
        <CardContent>
          {preparations.length === 0 ? (
            <EmptyState title="No preparations yet" description="Choose an assignment and document above to begin." />
          ) : (
            <ul className="space-y-4">
              {preparations.map((preparation) => (
                <li key={preparation.id} className="rounded-lg border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">{preparation.assignment?.title ?? "Assignment unavailable"}</p>
                    <Badge variant={preparation.state === "confirmed" ? "success" : "default"} className="capitalize">{STEP_LABEL[preparation.state]}</Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {preparation.document?.originalName ?? "Document unavailable"} · allowed: {preparation.assignment?.allowedMimeTypes.join(", ") ?? "—"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {preparation.state === "preparing" ? <Button size="sm" variant="outline" disabled={busy} onClick={() => action(preparation.id, "validate")}>Check constraints</Button> : null}
                    {(preparation.state === "validated") ? (
                      <>
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => action(preparation.id, "compress")}>Compress PDF</Button>
                        <Button size="sm" disabled={busy} onClick={() => action(preparation.id, "ready")}>Mark ready</Button>
                      </>
                    ) : null}
                    {preparation.state === "compressed" ? <Button size="sm" disabled={busy} onClick={() => action(preparation.id, "ready")}>Mark ready</Button> : null}
                    {preparation.state === "ready" ? (
                      <Button size="sm" variant="accent" disabled={busy} onClick={() => setReceipt({ id: preparation.id, confirmation: "", submittedAt: "" })}>
                        I submitted in the ERP <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Button>
                    ) : null}
                  </div>
                  {preparation.state === "ready" && receipt.id === preparation.id ? (
                    <div className="mt-3 grid gap-2 rounded-lg bg-muted/50 p-3 sm:grid-cols-2">
                      <input className={inputClass} placeholder="ERP confirmation / receipt number" value={receipt.confirmation} onChange={(e) => setReceipt({ ...receipt, confirmation: e.target.value })} />
                      <input className={inputClass} type="datetime-local" value={receipt.submittedAt} onChange={(e) => setReceipt({ ...receipt, submittedAt: e.target.value })} />
                      <Button size="sm" className="sm:col-span-2" disabled={busy || !receipt.confirmation || !receipt.submittedAt} onClick={confirmReceipt}>Record confirmation</Button>
                    </div>
                  ) : null}
                  {preparation.state === "confirmed" ? (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-success">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Receipt {preparation.erpConfirmation} recorded by the student. ERP status is student-reported, not verified by CampusOS.
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
