import { AttendanceOverview } from "@/components/dashboard/attendance-overview";
import { PendingAssignments } from "@/components/dashboard/pending-assignments";
import { RecentNotices } from "@/components/dashboard/recent-notices";
import { SubjectAttendance } from "@/components/dashboard/subject-attendance";
import { SyncStatusCard } from "@/components/dashboard/sync-status";
import { TimetablePreview } from "@/components/dashboard/timetable-preview";
import { UpcomingDeadlines } from "@/components/dashboard/upcoming-deadlines";
import { WelcomeSection } from "@/components/dashboard/welcome-section";
import { requirePageUser } from "@/lib/auth/session";
import { getDashboardViewModel } from "@/lib/services/dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await requirePageUser();
  const data = await getDashboardViewModel();

  return (
    <div className="space-y-5">
      <WelcomeSection profile={data.profile} generatedAt={data.generatedAt} />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <AttendanceOverview overall={data.overall} />
          <SubjectAttendance subjects={data.subjects} />
        </div>
        <div className="space-y-5 lg:col-span-4">
          <SyncStatusCard
            sync={data.sync}
            connectorName={data.connectorName}
            limitations={data.limitations}
            generatedAt={data.generatedAt}
          />
          <UpcomingDeadlines assignments={data.deadlines} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <PendingAssignments assignments={data.pending} />
        </div>
        <div className="lg:col-span-5">
          <RecentNotices notices={data.notices} />
        </div>
      </div>

      <TimetablePreview events={data.timetable} examinations={data.examinations} />
    </div>
  );
}
