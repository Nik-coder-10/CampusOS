import { ArrowUpRight } from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@campusos/ui";
import type { AttendanceHealth, AttendanceTotals } from "@campusos/shared-types";
import type { ReactNode } from "react";

const HEALTH_LABEL: Record<AttendanceHealth, string> = {
  good: "On track",
  warning: "Needs attention",
  critical: "At risk",
};

const HEALTH_VARIANT: Record<AttendanceHealth, "success" | "warning" | "danger"> = {
  good: "success",
  warning: "warning",
  critical: "danger",
};

function Ring({ percentage }: { percentage: number }): ReactNode {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percentage));

  return (
    <div className="relative h-[124px] w-[124px] shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="hsl(var(--accent))"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped / 100)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold tracking-[-0.04em]">{percentage}%</span>
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">overall</span>
      </div>
    </div>
  );
}

export function AttendanceOverview({ overall }: { overall: AttendanceTotals }) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>Overall attendance</CardTitle>
          <CardDescription>Share of classes attended across all subjects</CardDescription>
        </div>
        <Badge variant={HEALTH_VARIANT[overall.health]}>{HEALTH_LABEL[overall.health]}</Badge>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
          <Ring percentage={overall.percentage} />
          <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-4">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Attended</p>
              <p className="mt-1 text-lg font-semibold">{overall.present}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Total classes</p>
              <p className="mt-1 text-lg font-semibold">{overall.total}</p>
            </div>
            <div className="col-span-2 rounded-lg bg-muted/60 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
              University convention shown here: 75% is the safe threshold. Late arrivals count as
              attended; excused absences do not.
            </div>
          </div>
        </div>
        <p className="mt-4 flex items-center gap-1 text-[11px] text-muted-foreground">
          Detailed breakdown <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          <a href="/attendance" className="ml-0.5 font-medium text-foreground underline-offset-4 hover:underline">
            View attendance
          </a>
        </p>
      </CardContent>
    </Card>
  );
}
