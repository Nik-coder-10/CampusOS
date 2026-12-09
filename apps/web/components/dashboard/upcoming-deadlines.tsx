import Link from "next/link";
import { ArrowRight, Clock3 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, SourceBadge } from "@campusos/ui";
import { deadlineLabel, deadlineUrgency, formatDate } from "@/lib/format";
import type { Assignment } from "@campusos/shared-types";

export function UpcomingDeadlines({ assignments }: { assignments: Assignment[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Upcoming deadlines</CardTitle>
        <CardDescription>Next seven days of demo work</CardDescription>
      </CardHeader>
      <CardContent>
        {assignments.length === 0 ? (
          <EmptyState
            icon={<Clock3 className="h-4 w-4" aria-hidden="true" />}
            title="No deadlines ahead"
            description="Nothing is due in the next seven days in this demo snapshot."
          />
        ) : (
          <ol className="relative space-y-4 border-l border-border pl-4">
            {assignments.map((assignment) => {
              const urgency = deadlineUrgency(assignment.dueAt);
              const day = new Date(assignment.dueAt).getUTCDate();
              const month = new Intl.DateTimeFormat("en-IN", { month: "short" }).format(
                new Date(assignment.dueAt),
              );
              return (
                <li key={assignment.id} className="relative">
                  <span
                    className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-card ${
                      urgency === "today" || urgency === "overdue" ? "bg-destructive" : "bg-accent"
                    }`}
                  />
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-md bg-muted leading-none">
                      <span className="text-sm font-semibold">{day}</span>
                      <span className="text-[9px] uppercase text-muted-foreground">{month}</span>
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">{assignment.title}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {deadlineLabel(assignment.dueAt)} · {formatDate(assignment.dueAt)}
                      </p>
                      <div className="mt-1"><SourceBadge source={assignment.source} /></div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <Link
          href="/assignments"
          className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
        >
          Open assignment tracker <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  );
}
