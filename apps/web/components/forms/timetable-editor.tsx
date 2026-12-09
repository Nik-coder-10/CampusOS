"use client";
import { apiFetch } from "@/lib/client/api";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, SourceBadge } from "@campusos/ui";
import { StatusMessage, inputClass, type FormStatus } from "./status-message";
import type { ExaminationEvent, TimetableEvent } from "@campusos/shared-types";

export function TimetableEditor({
  events,
  examinations,
}: {
  events: TimetableEvent[];
  examinations: ExaminationEvent[];
}) {
  const router = useRouter();
  const [status, setStatus] = useState<FormStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [event, setEvent] = useState({ title: "", subjectCode: "", location: "", instructor: "", startsAt: "", endsAt: "", kind: "class" });
  const [exam, setExam] = useState({ title: "", subjectCode: "", venue: "", startsAt: "", endsAt: "" });

  async function submit(kind: "timetable" | "examination", payload: Record<string, unknown>) {
    setBusy(true);
    setStatus(null);
    try {
      const response = await apiFetch(`/api/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save entry");
      setStatus({ type: "success", message: "Entry saved as manual data." });
      router.refresh();
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Could not save entry" });
    } finally {
      setBusy(false);
    }
  }

  function submitEvent(e: FormEvent) {
    e.preventDefault();
    void submit("timetable", {
      ...event,
      startsAt: new Date(event.startsAt).toISOString(),
      endsAt: new Date(event.endsAt).toISOString(),
    });
    setEvent({ title: "", subjectCode: "", location: "", instructor: "", startsAt: "", endsAt: "", kind: "class" });
  }

  function submitExam(e: FormEvent) {
    e.preventDefault();
    void submit("examination", {
      ...exam,
      startsAt: new Date(exam.startsAt).toISOString(),
      endsAt: new Date(exam.endsAt).toISOString(),
    });
    setExam({ title: "", subjectCode: "", venue: "", startsAt: "", endsAt: "" });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Add class or lab</CardTitle><CardDescription>Weekly timetable entries</CardDescription></CardHeader>
          <CardContent>
            <form onSubmit={submitEvent} className="grid gap-3">
              <input className={inputClass} placeholder="Title" value={event.title} onChange={(e) => setEvent({ ...event, title: e.target.value })} required />
              <div className="grid grid-cols-2 gap-3">
                <input className={inputClass} placeholder="Subject code" value={event.subjectCode} onChange={(e) => setEvent({ ...event, subjectCode: e.target.value })} />
                <select className={inputClass} value={event.kind} onChange={(e) => setEvent({ ...event, kind: e.target.value })}>
                  <option value="class">Class</option><option value="lab">Lab</option><option value="event">Event</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input className={inputClass} placeholder="Classroom" value={event.location} onChange={(e) => setEvent({ ...event, location: e.target.value })} />
                <input className={inputClass} placeholder="Instructor" value={event.instructor} onChange={(e) => setEvent({ ...event, instructor: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input className={inputClass} type="datetime-local" value={event.startsAt} onChange={(e) => setEvent({ ...event, startsAt: e.target.value })} required />
                <input className={inputClass} type="datetime-local" value={event.endsAt} onChange={(e) => setEvent({ ...event, endsAt: e.target.value })} required />
              </div>
              <Button type="submit" disabled={busy}>Add timetable event</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Add examination</CardTitle><CardDescription>Upcoming exam dates</CardDescription></CardHeader>
          <CardContent>
            <form onSubmit={submitExam} className="grid gap-3">
              <input className={inputClass} placeholder="Examination title" value={exam.title} onChange={(e) => setExam({ ...exam, title: e.target.value })} required />
              <div className="grid grid-cols-2 gap-3">
                <input className={inputClass} placeholder="Subject code" value={exam.subjectCode} onChange={(e) => setExam({ ...exam, subjectCode: e.target.value })} />
                <input className={inputClass} placeholder="Venue" value={exam.venue} onChange={(e) => setExam({ ...exam, venue: e.target.value })} />
              </div>
              <input className={inputClass} type="datetime-local" value={exam.startsAt} onChange={(e) => setExam({ ...exam, startsAt: e.target.value })} required />
              <input className={inputClass} type="datetime-local" value={exam.endsAt} onChange={(e) => setExam({ ...exam, endsAt: e.target.value })} required />
              <Button type="submit" disabled={busy}>Add examination</Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <StatusMessage status={status} />
      <p className="text-xs text-muted-foreground">
        {events.length} manual timetable events · {examinations.length} manual examinations. Demo entries are shown separately on the dashboard.
      </p>
      <div className="flex flex-wrap gap-2">
        {events.slice(0, 5).map((item) => <SourceBadge key={item.id} source={item.source} />)}
      </div>
    </div>
  );
}
