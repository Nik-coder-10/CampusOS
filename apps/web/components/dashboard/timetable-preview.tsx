import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, Separator } from "@campusos/ui";
import { formatDay, formatTime, relativeDayLabel } from "@/lib/format";
import type { ExaminationEvent, TimetableEvent } from "@campusos/shared-types";

export function TimetablePreview({
  events,
  examinations,
}: {
  events: TimetableEvent[];
  examinations: ExaminationEvent[];
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>Schedule ahead</CardTitle>
          <CardDescription>Classes and examinations from the demo timetable</CardDescription>
        </div>
        <Link href="/timetable" className="text-xs font-medium text-accent hover:underline">
          Full timetable
        </Link>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Next classes
            </p>
            {events.length === 0 ? (
              <EmptyState title="No classes" description="No demo classes in this window." />
            ) : (
              <ul className="space-y-3">
                {events.slice(0, 5).map((event) => (
                  <li key={event.id} className="flex items-start gap-3">
                    <span className="w-[74px] shrink-0 font-mono text-[11px] text-muted-foreground">
                      {formatTime(event.startsAt)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">{event.title}</span>
                      <span className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                        <MapPin className="h-3 w-3" aria-hidden="true" /> {event.location}
                      </span>
                    </span>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {relativeDayLabel(event.startsAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="md:border-l md:border-border md:pl-6">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Upcoming examinations
            </p>
            {examinations.length === 0 ? (
              <EmptyState title="No exams" description="No demo examinations scheduled." />
            ) : (
              <ul className="space-y-3">
                {examinations.slice(0, 3).map((exam) => (
                  <li key={exam.id} className="flex items-start gap-3">
                    <span className="w-[74px] shrink-0 font-mono text-[11px] text-muted-foreground">
                      {formatDay(exam.startsAt)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">{exam.title}</span>
                      <span className="mt-0.5 block text-[10px] text-muted-foreground">
                        {formatTime(exam.startsAt)} · {exam.venue}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <Separator className="my-4" />
        <Link
          href="/timetable"
          className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
        >
          See full schedule <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  );
}
