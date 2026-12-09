"use client";
import { apiFetch } from "@/lib/client/api";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@campusos/ui";
import { StatusMessage, type FormStatus } from "./status-message";
import type { DocumentAsset } from "@campusos/shared-types";

function mb(bytes: number | null): string {
  return bytes === null ? "—" : `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function DocumentManager({ documents }: { documents: DocumentAsset[] }) {
  const router = useRouter();
  const [status, setStatus] = useState<FormStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [compress, setCompress] = useState(true);
  const [processing, setProcessing] = useState<{ reductionPercent: number; imagesOptimized: number } | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setStatus(null);
    setProcessing(null);
    const form = new FormData();
    form.append("file", file);
    form.append("compress", String(compress));
    try {
      const response = await apiFetch("/api/documents", { method: "POST", body: form });
      const data: { error?: string; processing?: { ok: boolean; reason?: string; reductionPercent?: number; imagesOptimized?: number } } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Upload failed");
      if (data.processing?.ok) {
        setProcessing({
          reductionPercent: data.processing.reductionPercent ?? 0,
          imagesOptimized: data.processing.imagesOptimized ?? 0,
        });
      }
      setStatus({ type: "success", message: "PDF validated; original preserved and optimized copy stored separately." });
      router.refresh();
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Upload failed" });
    } finally {
      setBusy(false);
    }
  }

  async function preview(documentId: string, optimized: boolean) {
    const response = await apiFetch(
      `/api/documents/url?id=${encodeURIComponent(documentId)}${optimized ? "&variant=optimized" : ""}`,
    );
    const data: { url?: string; error?: string } = await response.json();
    if (response.ok && data.url) window.open(data.url, "_blank", "noopener,noreferrer");
    else setStatus({ type: "error", message: data.error ?? "Preview unavailable" });
  }

  async function retry(documentId: string) {
    setBusy(true);
    const response = await apiFetch("/api/documents/process", {
      method: "POST",
      body: JSON.stringify({ id: documentId }),
    });
    if (response.ok) setStatus({ type: "success", message: "Optimization retried from the stored original." });
    else setStatus({ type: "error", message: "Optimization retry failed" });
    setBusy(false);
    router.refresh();
  }

  async function remove(documentId: string) {
    const response = await apiFetch(`/api/documents?id=${encodeURIComponent(documentId)}`, {
      method: "DELETE",
    });
    if (response.ok) setStatus({ type: "success", message: "Document and both stored objects deleted." });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle>Upload a PDF</CardTitle><CardDescription>Extension, MIME type and magic bytes are checked. The original is never modified.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border px-4 py-8 text-sm text-muted-foreground hover:bg-muted/40">
            <UploadCloud className="h-5 w-5" aria-hidden="true" />
            Select a PDF (max 10 MB)
            <input type="file" accept="application/pdf,.pdf" className="hidden" disabled={busy} onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file); }} />
          </label>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={compress} onChange={(e) => setCompress(e.target.checked)} />
            Generate an optimized copy (lossy image recompression, quality 60)
          </label>
          <StatusMessage status={status} />
          {processing ? (
            <div className="rounded-lg bg-muted/60 p-3 text-xs">
              Reduction: <span className="font-semibold">{processing.reductionPercent}%</span> · images optimized: {processing.imagesOptimized}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Document library</CardTitle><CardDescription>{documents.length} stored originals</CardDescription></CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <EmptyState title="No documents yet" description="Upload a PDF to validate and optimize it." />
          ) : (
            <ul className="divide-y divide-border">
              {documents.map((document) => (
                <li key={document.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{document.originalName}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">Original {mb(document.originalBytes)} · Optimized {mb(document.optimizedBytes)}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Badge variant={document.state === "failed" ? "danger" : document.state === "processed" ? "success" : "default"} className="capitalize">{document.state}</Badge>
                    <Button size="sm" variant="outline" onClick={() => preview(document.id, Boolean(document.optimizedPath))}>Preview</Button>
                    {document.state === "failed" ? <Button size="sm" variant="outline" onClick={() => retry(document.id)} disabled={busy}>Retry</Button> : null}
                    <Button size="sm" variant="ghost" onClick={() => remove(document.id)}>Delete</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <p className="text-[11px] text-muted-foreground">
        Storage is private: Supabase bucket in production, local dev folder otherwise. Previews use 60-second signed URLs only.
      </p>
    </div>
  );
}
