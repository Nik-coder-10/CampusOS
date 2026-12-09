import Link from "next/link";
import { FileX2, Info } from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, cn } from "@campusos/ui";
import { PageHeader } from "@/components/page-header";
import { deadlineLabel, deadlineUrgency, formatDate } from "@/lib/format";
import { getAssignmentsPageData } from "@/lib/services/erp-data";
import type { AssignmentStatus } from "@campusos/shared-types";

export const dynamic = "force-dynamic";

const STATUSES: readonly AssignmentStatus[] = ["pending", "submitted", "graded"];

export default async function AssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const active = STATUSES.find((item) => item === status);
  const { assignments } = await getAssignmentsPageData(active);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Assignments"
        description="Track demo assignments and deadlines. Submission to the ERP is not available in milestone 1."
      />

      <div className="flex flex-wrap gap-2">
        <Link
          href="/assignments"
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs",
            !active
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border text-muted-foreground hover:bg-muted",
          )}
        >
          All
        </Link>
        {STATUSES.map((item) => (
          <Link
            key={item}
            href={`/assignments?status=${item}`}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs capitalize",
              active === item
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:bg-muted",
            )}
          >
            {item}
          </Link>
        ))}
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border border-border bg-card px-4 py-3.5 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
        <p>
          <span className="font-medium text-foreground">Submissions are disabled.</span> CampusOS does
          not post to the ERP, bypass any control, or accept ERP passwords. File validation exists as
          a metadata-only preflight at <code className="font-mono">POST /api/files/validate</code>.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Assignment tracker</CardTitle>
          <CardDescription>{assignments.length} demo records</CardDescription>
        </CardHeader>
        <CardContent>
          {assignments.length === 0 ? (
            <EmptyState
              icon={<FileX2 className="h-4 w-4" aria-hidden="true" />}
              title="Nothing here"
              description="No demo assignments match this status filter."
            />
          ) : (
            <ul className="divide-y divide-border">
              {assignments.map((assignment) => {
                const urgency = deadlineUrgency(assignment.dueAt);
                return (
                  <li key={assignment.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium">{assignment.title}</p>
                        <Badge variant={assignment.status === "pending" ? "accent" : "default"} className="capitalize">
                          {assignment.status}
                        </Badge>
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                        {assignment.subjectCode} · {assignment.subjectName}
                      </p>
                      <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground">
                        {assignment.description}
                      </p>
                    </div>
                    <div className="shrink-0 text-left sm:text-right">
                      <p className="text-xs font-medium">{deadlineLabel(assignment.dueAt)}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {formatDate(assignment.dueAt)}
                      </p>
                      {assignment.status === "pending" ? (
                        <Badge
                          variant={
                            urgency === "overdue" || urgency === "today"
                              ? "danger"
                              : urgency === "soon"
                                ? "warning"
                                : "default"
                          }
                          className="mt-2 capitalize"
                        >
                          {urgency}
                        </Badge>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
