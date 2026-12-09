"use client";
import { apiFetch } from "@/lib/client/api";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BellRing, Clock3 } from "lucide-react";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@campusos/ui";
import { formatInTimeZone } from "@campusos/shared-types";
import { StatusMessage, inputClass, type FormStatus } from "./status-message";
import type { InAppNotification, Reminder, ReminderPreference } from "@campusos/shared-types";

const TOGGLES: Array<{ key: keyof ReminderPreference; label: string; hint: string }> = [
  { key: "enabled", label: "Enable reminders", hint: "Master switch" },
  { key: "days7", label: "7 days before", hint: "Weekly heads-up" },
  { key: "days3", label: "3 days before", hint: "Planning window" },
  { key: "hours24", label: "24 hours before", hint: "Day-before alert" },
  { key: "hours1", label: "1 hour before", hint: "Final alert" },
  { key: "inApp", label: "In-app notifications", hint: "Stored on this device account" },
  { key: "webPush", label: "Web Push (future)", hint: "Interface only; no push is sent" },
];

export function ReminderPreferencesForm({
  preferences,
  reminders,
  notifications,
}: {
  preferences: ReminderPreference;
  reminders: Reminder[];
  notifications: InAppNotification[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(preferences);
  const [status, setStatus] = useState<FormStatus | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch("/api/reminders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save preferences");
      setStatus({ type: "success", message: "Preferences saved; reminder plan rebuilt with dedupe keys." });
      router.refresh();
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Could not save" });
    } finally {
      setBusy(false);
    }
  }

  async function run(action: "sync" | "dispatch") {
    setBusy(true);
    try {
      const response = await apiFetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data: { error?: string; result?: unknown[] } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Action failed");
      setStatus({ type: "success", message: `${action === "sync" ? "Reminder plan synced" : "Due reminders dispatched"}${data.result ? ` (${data.result.length})` : ""}.` });
      router.refresh();
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Action failed" });
    } finally {
      setBusy(false);
    }
  }

  async function markRead(id: string) {
    const response = await apiFetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (response.ok) router.refresh();
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle>Notification preferences</CardTitle><CardDescription>Times are interpreted in Asia/Kolkata. Reminders are scheduled server-side.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <input className={inputClass} value={draft.timeZone} onChange={(e) => setDraft({ ...draft, timeZone: e.target.value })} aria-label="Time zone" />
          <div className="grid gap-2 sm:grid-cols-2">
            {TOGGLES.map((toggle) => (
              <label key={String(toggle.key)} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-xs">
                <span>
                  <span className="block font-medium">{toggle.label}</span>
                  <span className="mt-0.5 block text-muted-foreground">{toggle.hint}</span>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(draft[toggle.key])}
                  onChange={(e) => setDraft({ ...draft, [toggle.key]: e.target.checked })}
                />
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={save} disabled={busy}>Save preferences</Button>
            <Button variant="outline" onClick={() => run("sync")} disabled={busy}>Sync reminder plan</Button>
            <Button variant="outline" onClick={() => run("dispatch")} disabled={busy}>Dispatch due now (fallback)</Button>
          </div>
          <StatusMessage status={status} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Scheduled reminders</CardTitle><CardDescription>{reminders.length} deduplicated jobs</CardDescription></CardHeader>
          <CardContent>
            {reminders.length === 0 ? (
              <EmptyState title="No reminders" description="Create an assignment to schedule reminders." />
            ) : (
              <ul className="divide-y divide-border">
                {reminders.slice(0, 8).map((reminder) => (
                  <li key={reminder.id} className="flex items-center justify-between gap-3 py-2.5 text-xs first:pt-0 last:pb-0">
                    <span className="flex items-center gap-2"><Clock3 className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />{reminder.offsetMinutes}m before</span>
                    <span className="text-right text-muted-foreground">
                      {formatInTimeZone(reminder.scheduledAt, preferences.timeZone)}
                      <Badge variant={reminder.state === "scheduled" ? "accent" : "default"} className="ml-2 capitalize">{reminder.state}</Badge>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>In-app notifications</CardTitle><CardDescription>{notifications.length} delivered reminders</CardDescription></CardHeader>
          <CardContent>
            {notifications.length === 0 ? (
              <EmptyState icon={<BellRing className="h-4 w-4" aria-hidden="true" />} title="Nothing delivered yet" description="Due reminders will appear here." />
            ) : (
              <ul className="divide-y divide-border">
                {notifications.slice(0, 8).map((notification) => (
                  <li key={notification.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium">{notification.title}</p>
                      {notification.readAt ? <Badge variant="default">Read</Badge> : <Button size="sm" variant="ghost" onClick={() => markRead(notification.id)}>Mark read</Button>}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{notification.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
