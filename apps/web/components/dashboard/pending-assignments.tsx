import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  SourceBadge,
} from "@campusos/ui";
import { deadlineLabel, deadlineUrgency } from "@/lib/format";
import type { Assignment } from "@campusos/shared-types";

export function PendingAssignments({ assignments }: { assignments: Assignment[] }) {
  return (
    <Card className="h-full">
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>Pending assignments</CardTitle>
          <CardDescription>Open work, earliest deadline first</CardDescription>
        </div>
        <Badge variant="outline">{assignments.length} open</Badge>
      </CardHeader>
      <CardContent>
        {assignments.length === 0 ? (
          <EmptyState
            title="Nothing pending"
            description="No open demo assignments. Live submissions remain disabled."
          />
        ) : (
          <ul className="divide-y divide-border">
            {assignments.slice(0, 5).map((assignment) => {
              const urgency = deadlineUrgency(assignment.dueAt);
              return (
                <li key={assignment.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{assignment.title}</p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                      {assignment.subjectCode} · {assignment.subjectName}
                    </p>
                    <div className="mt-1"><SourceBadge source={assignment.source} /></div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-medium">{deadlineLabel(assignment.dueAt)}</p>
                    <Badge
                      variant={
                        urgency === "overdue" || urgency === "today"
                          ? "danger"
                          : urgency === "soon"
                            ? "warning"
                            : "default"
                      }
                      className="mt-1"
                    >
                      {urgency}
                    </Badge>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <Link
          href="/assignments"
          className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
        >
          View assignments <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  );
}
