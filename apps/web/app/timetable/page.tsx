import Link from "next/link";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, cn } from "@campusos/ui";
import { TimetableEditor } from "@/components/forms/timetable-editor";
import { PageHeader } from "@/components/page-header";
import { getUserData } from "@/lib/data/views";
import { formatDate, formatDay, formatDayKey, formatTime } from "@/lib/format";
import { getTimetablePageData } from "@/lib/services/erp-data";
import type { TimetableEvent } from "@campusos/shared-types";

export const dynamic = "force-dynamic";

export default async function TimetablePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  const activeView = view === "week" ? "week" : "calendar";
  const { events, examinations } = await getTimetablePageData();
  const userData = await getUserData();

  const allEvents = [...events, ...userData.timetable];
  const allExaminations = [...examinations, ...userData.examinations];
  const grouped = new Map<string, TimetableEvent[]>();
  for (const event of allEvents) {
    const key = formatDayKey(event.startsAt);
    const bucket = grouped.get(key) ?? [];
    bucket.push(event);
    grouped.set(key, bucket);
  }
  const days = [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Timetable & exams"
        description="Maintain your weekly timetable and examination dates. Demo and manual entries are labelled separately."
      />

      <div className="flex gap-2">
        <Link href="/timetable?view=calendar" className={cn("rounded-full border px-3 py-1.5 text-xs", activeView === "calendar" ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-muted")}>Calendar view</Link>
        <Link href="/timetable?view=week" className={cn("rounded-full border px-3 py-1.5 text-xs", activeView === "week" ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-muted")}>Weekly view</Link>
      </div>

      <TimetableEditor events={userData.timetable} examinations={userData.examinations} />

      <Card>
        <CardHeader>
          <CardTitle>{activeView === "week" ? "Weekly timetable" : "Calendar schedule"}</CardTitle>
          <CardDescription>{allEvents.length} events · {allExaminations.length} examinations</CardDescription>
        </CardHeader>
        <CardContent>
          {days.length === 0 ? (
            <EmptyState title="No events" description="No demo classes fall in this date range." />
          ) : (
            <div className="space-y-5">
              {days.map(([key, dayEvents]) => (
                <div key={key}>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {formatDay(`${key}T09:00:00Z`)}
                  </p>
                  <div className="space-y-2">
                    {dayEvents.map((event) => (
                      <div
                        key={event.id}
                        className="flex flex-col gap-1 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:gap-4"
                      >
                        <span className="w-28 shrink-0 font-mono text-xs text-muted-foreground">
                          {formatTime(event.startsAt)} – {formatTime(event.endsAt)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{event.title}</p>
                          <p className="text-[11px] text-muted-foreground">{event.location}{event.instructor ? ` · ${event.instructor}` : ""}</p>
                        </div>
                        <Badge variant="default" className="w-fit capitalize">
                          {event.kind}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Examination schedule</CardTitle>
          <CardDescription>{allExaminations.length} upcoming examinations</CardDescription>
        </CardHeader>
        <CardContent>
          {allExaminations.length === 0 ? (
            <EmptyState title="No examinations" description="No exams are scheduled." />
          ) : (
            <ul className="divide-y divide-border">
              {allExaminations.map((exam) => (
                <li key={exam.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium">{exam.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {exam.subjectCode ?? "—"} · {exam.venue}
                    </p>
                  </div>
                  <div className="text-left text-xs sm:text-right">
                    <p className="font-medium">{formatDate(exam.startsAt)}</p>
                    <p className="mt-0.5 text-muted-foreground">
                      {formatTime(exam.startsAt)} – {formatTime(exam.endsAt)}
                    </p>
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
