import { getErpConnector } from "@campusos/erp-connectors";
import {
  MS_PER_DAY,
  overallAttendance,
  pendingAssignments,
  upcomingDeadlines,
  type Assignment,
  type AttendanceSummary,
  type AttendanceTotals,
  type ExaminationEvent,
  type Notice,
  type StudentProfile,
  type SyncStatus,
  type TimetableEvent,
} from "@campusos/shared-types";

export interface DashboardViewModel {
  profile: StudentProfile;
  overall: AttendanceTotals;
  subjects: AttendanceSummary[];
  pending: Assignment[];
  deadlines: Assignment[];
  notices: Notice[];
  timetable: TimetableEvent[];
  examinations: ExaminationEvent[];
  sync: SyncStatus;
  limitations: readonly string[];
  connectorName: string;
  generatedAt: string;
}

/**
 * Server-only composition layer. Business calculations come from shared
 * domain functions; all records originate from the configured connector.
 */
export async function getDashboardViewModel(now: Date = new Date()): Promise<DashboardViewModel> {
  const connector = getErpConnector();
  const weekAhead = new Date(now.getTime() + 7 * MS_PER_DAY);
  const termAhead = new Date(now.getTime() + 60 * MS_PER_DAY);

  const [profile, attendance, subjects, assignments, notices, timetable, examinations, sync] =
    await Promise.all([
      connector.getStudentProfile(null),
      connector.getAttendance(null),
      connector.getAttendanceSummary(null),
      connector.getAssignments(null),
      connector.getNotices(null, { limit: 4 }),
      connector.getTimetable(null, { from: now.toISOString(), to: weekAhead.toISOString() }),
      connector.getExaminations(null, { from: now.toISOString(), to: termAhead.toISOString() }),
      connector.getSyncStatus(null),
    ]);

  return {
    profile,
    overall: overallAttendance(attendance),
    subjects,
    pending: pendingAssignments(assignments),
    deadlines: upcomingDeadlines(assignments, now),
    notices,
    timetable,
    examinations,
    sync,
    limitations: connector.getLimitations(),
    connectorName: connector.displayName,
    generatedAt: now.toISOString(),
  };
}
