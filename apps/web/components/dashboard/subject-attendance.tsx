import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, Progress } from "@campusos/ui";
import type { AttendanceHealth, AttendanceSummary } from "@campusos/shared-types";

const CONFIG: Record<AttendanceHealth, { label: string; variant: "success" | "warning" | "danger"; indicator: string }> = {
  good: { label: "Good", variant: "success", indicator: "bg-success" },
  warning: { label: "Watch", variant: "warning", indicator: "bg-warning" },
  critical: { label: "Low", variant: "danger", indicator: "bg-destructive" },
};

export function SubjectAttendance({ subjects }: { subjects: AttendanceSummary[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Subject-wise attendance</CardTitle>
        <CardDescription>Weakest subjects first · demo snapshot</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {subjects.length === 0 ? (
          <EmptyState title="No attendance records" description="There are no demo attendance records to display." />
        ) : (
          subjects.map((subject) => {
            const config = CONFIG[subject.health];
            return (
              <div key={subject.subjectCode} className="space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{subject.subjectName}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{subject.subjectCode}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-semibold tabular-nums">{subject.percentage}%</span>
                    <Badge variant={config.variant}>{config.label}</Badge>
                  </div>
                </div>
                <Progress
                  value={subject.percentage}
                  aria-label={`${subject.subjectName} attendance`}
                  indicatorClassName={config.indicator}
                />
                <p className="text-[11px] text-muted-foreground">
                  {subject.present} of {subject.total} classes attended
                </p>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
