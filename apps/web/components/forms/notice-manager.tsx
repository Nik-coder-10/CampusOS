"use client";
import { apiFetch } from "@/lib/client/api";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, CheckCheck } from "lucide-react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, SourceBadge, cn } from "@campusos/ui";
import { StatusMessage, inputClass, type FormStatus } from "./status-message";
import type { Notice } from "@campusos/shared-types";

const CATEGORIES = ["academic", "administrative", "exam", "event", "placement"] as const;

export function NoticeManager({ notices }: { notices: Notice[] }) {
  const router = useRouter();
  const [status, setStatus] = useState<FormStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState({
    title: "",
    body: "",
    category: "academic" as (typeof CATEGORIES)[number],
    isPinned: false,
  });
  const [attachment, setAttachment] = useState<File | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    const form = new FormData();
    form.append("title", fields.title);
    form.append("body", fields.body);
    form.append("category", fields.category);
    form.append("publishedAt", new Date().toISOString());
    form.append("isPinned", String(fields.isPinned));
    if (attachment) form.append("attachment", attachment);
    try {
      const response = await apiFetch("/api/notices", { method: "POST", body: form });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create notice");
      setStatus({ type: "success", message: "Notice saved (PDF attachment accepted only)." });
      setFields({ title: "", body: "", category: "academic", isPinned: false });
      setAttachment(null);
      router.refresh();
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Could not create notice" });
    } finally {
      setBusy(false);
    }
  }

  async function toggle(notice: Notice, patch: Record<string, boolean>) {
    const response = await apiFetch("/api/notices", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: notice.id, ...patch }),
    });
    if (response.ok) router.refresh();
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Add a notice</CardTitle>
          <CardDescription>Manually recorded announcements; one optional PDF attachment.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-3">
            <input className={inputClass} placeholder="Title" value={fields.title} onChange={(e) => setFields({ ...fields, title: e.target.value })} required />
            <textarea className={`${inputClass} h-20 py-2`} placeholder="Notice body" value={fields.body} onChange={(e) => setFields({ ...fields, body: e.target.value })} required />
            <div className="flex flex-wrap gap-3">
              <select className={inputClass} value={fields.category} onChange={(e) => setFields({ ...fields, category: e.target.value as (typeof CATEGORIES)[number] })}>
                {CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={fields.isPinned} onChange={(e) => setFields({ ...fields, isPinned: e.target.checked })} />
                Pin notice
              </label>
              <input type="file" accept="application/pdf,.pdf" className="text-xs" onChange={(e) => setAttachment(e.target.files?.[0] ?? null)} />
            </div>
            <Button type="submit" disabled={busy}>Save notice</Button>
          </form>
          <StatusMessage status={status} className="mt-3" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Manage notices</CardTitle>
          <CardDescription>{notices.length} user-owned notices</CardDescription>
        </CardHeader>
        <CardContent>
          {notices.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No manually added notices yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {notices.map((notice) => (
                <li key={notice.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{notice.title}</p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{notice.body}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <SourceBadge source={notice.source} />
                      {notice.attachmentName ? <span className="text-[10px] text-muted-foreground">PDF: {notice.attachmentName}</span> : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button variant="ghost" size="icon" aria-label="Toggle bookmark" onClick={() => toggle(notice, { isBookmarked: !notice.isBookmarked })}>
                      <Bookmark className={cn("h-4 w-4", notice.isBookmarked && "fill-accent text-accent")} />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Toggle read" onClick={() => toggle(notice, { isRead: !notice.isRead })}>
                      <CheckCheck className={cn("h-4 w-4", notice.isRead && "text-success")} />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
