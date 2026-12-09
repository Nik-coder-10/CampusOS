import Link from "next/link";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, cn } from "@campusos/ui";
import { AttendanceOverview } from "@/components/dashboard/attendance-overview";
import { SubjectAttendance } from "@/components/dashboard/subject-attendance";
import { PageHeader } from "@/components/page-header";
import { formatDay } from "@/lib/format";
import { getAttendancePageData } from "@/lib/services/erp-data";
import type { AttendanceStatus } from "@campusos/shared-types";

export const dynamic = "force-dynamic";

const STATUS_VARIANT: Record<AttendanceStatus, "success" | "warning" | "danger" | "default"> = {
  present: "success",
  late: "warning",
  absent: "danger",
  excused: "default",
};

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const { subject } = await searchParams;
  const data = await getAttendancePageData(subject);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Attendance"
        description="Review fictional attendance records by subject. Live ERP attendance is not connected."
      />

      <div className="flex flex-wrap gap-2">
        <Link
          href="/attendance"
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs",
            !data.selectedSubject
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border text-muted-foreground hover:bg-muted",
          )}
        >
          All subjects
        </Link>
        {data.subjects.map((item) => (
          <Link
            key={item.subjectCode}
            href={`/attendance?subject=${encodeURIComponent(item.subjectCode)}`}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs",
              data.selectedSubject === item.subjectCode
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:bg-muted",
            )}
          >
            {item.subjectCode}
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AttendanceOverview overall={data.overall} />
        </div>
        <SubjectAttendance subjects={data.subjects} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Class log</CardTitle>
          <CardDescription>
            {data.selectedSubject ?? "All subjects"} · {data.attendance.length} demo records
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.attendance.length === 0 ? (
            <EmptyState
              title="No records for this subject"
              description="Choose a different subject filter to see the demo attendance log."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="pb-2 font-medium">Date</th>
                    <th className="pb-2 font-medium">Subject</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.attendance.slice(0, 40).map((record) => (
                    <tr key={record.id}>
                      <td className="py-2.5 font-mono text-xs text-muted-foreground">
                        {formatDay(`${record.date}T09:00:00Z`)}
                      </td>
                      <td className="py-2.5">
                        <span className="block font-medium">{record.subjectName}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {record.subjectCode}
                        </span>
                      </td>
                      <td className="py-2.5">
                        <Badge variant={STATUS_VARIANT[record.status]} className="capitalize">
                          {record.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
