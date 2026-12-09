import { getErpConnector } from "@campusos/erp-connectors";
import {
  MS_PER_DAY,
  overallAttendance,
  sortAssignmentsByDeadline,
  type AssignmentStatus,
  type NoticeCategory,
} from "@campusos/shared-types";

export async function getAttendancePageData(subjectCode?: string) {
  const connector = getErpConnector();
  const [attendance, subjects] = await Promise.all([
    connector.getAttendance(null, subjectCode ? { subjectCode } : undefined),
    connector.getAttendanceSummary(null),
  ]);
  const filtered = subjectCode
    ? attendance.filter((record) => record.subjectCode === subjectCode)
    : attendance;

  return {
    attendance: filtered,
    subjects,
    overall: overallAttendance(filtered),
    selectedSubject: subjectCode ?? null,
    limitations: connector.getLimitations(),
  };
}

export async function getNoticesPageData(category?: NoticeCategory) {
  const connector = getErpConnector();
  const notices = await connector.getNotices(null, category ? { category } : undefined);
  return { notices, selectedCategory: category ?? null };
}

export async function getAssignmentsPageData(status?: AssignmentStatus) {
  const connector = getErpConnector();
  const assignments = await connector.getAssignments(null, status ? { status } : undefined);
  return {
    assignments: sortAssignmentsByDeadline(assignments),
    selectedStatus: status ?? null,
    limitations: connector.getLimitations(),
  };
}

export async function getTimetablePageData(now: Date = new Date()) {
  const connector = getErpConnector();
  const from = new Date(now.getTime() - MS_PER_DAY).toISOString();
  const to = new Date(now.getTime() + 14 * MS_PER_DAY).toISOString();
  const termAhead = new Date(now.getTime() + 90 * MS_PER_DAY).toISOString();

  const [events, examinations] = await Promise.all([
    connector.getTimetable(null, { from, to }),
    connector.getExaminations(null, { from: now.toISOString(), to: termAhead }),
  ]);
  return { events, examinations };
}
