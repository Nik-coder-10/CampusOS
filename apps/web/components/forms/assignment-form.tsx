"use client";
import { apiFetch } from "@/lib/client/api";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@campusos/ui";
import { StatusMessage, inputClass, type FormStatus } from "./status-message";

export function AssignmentForm() {
  const router = useRouter();
  const [status, setStatus] = useState<FormStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState({
    title: "",
    subjectCode: "",
    subjectName: "",
    description: "",
    dueAt: "",
    maxFileSizeMb: "10",
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch("/api/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields,
          dueAt: new Date(fields.dueAt).toISOString(),
          maxFileSizeMb: Number(fields.maxFileSizeMb),
          allowedMimeTypes: ["application/pdf"],
          status: "pending",
        }),
      });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create assignment");
      setStatus({ type: "success", message: "Assignment created and reminders scheduled." });
      setFields({ title: "", subjectCode: "", subjectName: "", description: "", dueAt: "", maxFileSizeMb: "10" });
      router.refresh();
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Could not create assignment" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="h-4 w-4 text-accent" aria-hidden="true" /> Add assignment
        </CardTitle>
        <CardDescription>Manual assignments are separate from ERP records.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <input className={inputClass} placeholder="Title" value={fields.title} onChange={(e) => setFields({ ...fields, title: e.target.value })} required />
          <input className={inputClass} placeholder="Subject code" value={fields.subjectCode} onChange={(e) => setFields({ ...fields, subjectCode: e.target.value })} required />
          <input className={`${inputClass} sm:col-span-2`} placeholder="Subject name" value={fields.subjectName} onChange={(e) => setFields({ ...fields, subjectName: e.target.value })} required />
          <textarea className={`${inputClass} h-20 py-2 sm:col-span-2`} placeholder="Description" value={fields.description} onChange={(e) => setFields({ ...fields, description: e.target.value })} />
          <input className={inputClass} type="datetime-local" value={fields.dueAt} onChange={(e) => setFields({ ...fields, dueAt: e.target.value })} required />
          <input className={inputClass} type="number" min="1" max="50" value={fields.maxFileSizeMb} onChange={(e) => setFields({ ...fields, maxFileSizeMb: e.target.value })} aria-label="Maximum file size in MB" />
          <Button type="submit" disabled={busy} className="sm:col-span-2">Create assignment</Button>
        </form>
        <StatusMessage status={status} className="mt-3" />
      </CardContent>
    </Card>
  );
}
