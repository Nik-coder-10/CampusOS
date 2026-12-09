import Link from "next/link";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, SourceBadge, cn } from "@campusos/ui";
import { attendanceProjections } from "@campusos/shared-types";
import { AttendanceManager } from "@/components/forms/attendance-manager";
import { AttendanceOverview } from "@/components/dashboard/attendance-overview";
import { getUserData } from "@/lib/data/views";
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
  const userData = await getUserData();
  const projections = attendanceProjections(userData.attendance);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Attendance"
        description="Add, import and analyse attendance. Demo, manual and imported records are labelled separately; no data is ERP-verified."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <AttendanceManager imports={userData.imports} />
        <Card>
          <CardHeader>
            <CardTitle>Attendance projections</CardTitle>
            <CardDescription>Consecutive classes needed to reach 75%, 80% and 85%</CardDescription>
          </CardHeader>
          <CardContent>
            {projections.length === 0 ? (
              <EmptyState title="No imported or manual records" description="Add an attendance record or import a CSV to see projections." />
            ) : (
              <ul className="divide-y divide-border">
                {projections.map((projection) => (
                  <li key={projection.subject.subjectCode} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{projection.subject.subjectName}</p>
                      <SourceBadge source={projection.subject.source} />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {projection.subject.present}/{projection.subject.total} attended · {projection.subject.percentage}%
                      {projection.shortage ? " · below 75%" : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                      {([75, 80, 85] as const).map((target) => (
                        <span key={target} className="rounded-md bg-muted px-2 py-1">
                          {target}%: <strong>{projection.targets[target] ?? "n/a"}</strong> classes
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your attendance records</CardTitle>
          <CardDescription>{userData.attendance.length} manual/imported records</CardDescription>
        </CardHeader>
        <CardContent>
          {userData.attendance.length === 0 ? (
            <EmptyState title="No user-owned attendance records" description="Demo records below are fictional and not your data." />
          ) : (
            <ul className="divide-y divide-border">
              {userData.attendance.slice(0, 12).map((record) => (
                <li key={record.id} className="flex items-center justify-between gap-3 py-2 text-xs first:pt-0 last:pb-0">
                  <span className="truncate">{record.subjectName} <span className="font-mono text-[10px] text-muted-foreground">{record.date}</span></span>
                  <span className="flex shrink-0 items-center gap-2"><Badge variant="default" className="capitalize">{record.status}</Badge><SourceBadge source={record.source} /></span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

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
