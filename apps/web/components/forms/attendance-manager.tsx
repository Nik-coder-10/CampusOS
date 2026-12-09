"use client";
import { apiFetch } from "@/lib/client/api";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, SourceBadge } from "@campusos/ui";
import { StatusMessage, inputClass, type FormStatus } from "./status-message";
import type { AttendanceImport } from "@campusos/shared-types";

export function AttendanceManager({ imports }: { imports: AttendanceImport[] }) {
  const router = useRouter();
  const [status, setStatus] = useState<FormStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState({
    subjectCode: "",
    subjectName: "",
    date: "",
    status: "present",
  });

  async function uploadCsv(file: File) {
    setBusy(true);
    setStatus(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const response = await apiFetch("/api/attendance/import", { method: "POST", body: form });
      const data: { imported?: number; rejected?: number; error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Import failed");
      setStatus({
        type: "success",
        message: `Imported ${data.imported} rows${data.rejected ? `, rejected ${data.rejected}` : ""}.`,
      });
      router.refresh();
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Import failed" });
    } finally {
      setBusy(false);
    }
  }

  async function addManual(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not add record");
      setStatus({ type: "success", message: "Attendance record added as manual data." });
      setFields({ subjectCode: "", subjectName: "", date: "", status: "present" });
      router.refresh();
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Could not add record" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Add attendance record</CardTitle>
          <CardDescription>Manual entries are labelled and never treated as ERP-verified.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={addManual} className="grid gap-3 sm:grid-cols-2">
            <input
              className={inputClass}
              placeholder="Subject code"
              value={fields.subjectCode}
              onChange={(event) => setFields({ ...fields, subjectCode: event.target.value })}
              required
            />
            <input
              className={inputClass}
              placeholder="Subject name"
              value={fields.subjectName}
              onChange={(event) => setFields({ ...fields, subjectName: event.target.value })}
              required
            />
            <input
              className={inputClass}
              type="date"
              value={fields.date}
              onChange={(event) => setFields({ ...fields, date: event.target.value })}
              required
            />
            <select
              className={inputClass}
              value={fields.status}
              onChange={(event) => setFields({ ...fields, status: event.target.value })}
            >
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="absent">Absent</option>
              <option value="excused">Excused</option>
            </select>
            <Button type="submit" disabled={busy} className="sm:col-span-2">
              Add record
            </Button>
          </form>
          <StatusMessage status={status} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Import attendance CSV</CardTitle>
          <CardDescription>Columns: subjectCode, subjectName, date (YYYY-MM-DD), status.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border px-4 py-6 text-sm text-muted-foreground hover:bg-muted/40">
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            Choose a CSV file (max 1 MB)
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadCsv(file);
              }}
            />
          </label>
          <p className="text-[11px] text-muted-foreground">
            Invalid rows are reported, never silently coerced. Imported records are stamped
            <code className="font-mono"> source: &quot;imported&quot;</code>.
          </p>
          {imports.length === 0 ? (
            <p className="text-xs text-muted-foreground">No imports yet.</p>
          ) : (
            <ul className="divide-y divide-border text-xs">
              {imports.slice(0, 6).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="truncate">{item.fileName}</span>
                  <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
                    {item.importedCount}/{item.rowCount} rows
                    <SourceBadge source={item.source} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
