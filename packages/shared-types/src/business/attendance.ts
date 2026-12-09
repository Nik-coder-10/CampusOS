import type {
  AttendanceHealth,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceSummary,
  DataSource,
} from "../domain.ts";

/** Marks the threshold below which a student is considered at risk. */
export const ATTENDANCE_THRESHOLDS = {
  warning: 75,
  critical: 65,
} as const;

/** Late arrivals are counted as attended; excused absences are not. */
export function countedAsPresent(status: AttendanceStatus): boolean {
  return status === "present" || status === "late";
}

export function attendancePercentage(present: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((present / total) * 1000) / 10;
}

export function attendanceHealth(percentage: number): AttendanceHealth {
  if (percentage < ATTENDANCE_THRESHOLDS.critical) return "critical";
  if (percentage < ATTENDANCE_THRESHOLDS.warning) return "warning";
  return "good";
}

export interface AttendanceTotals {
  present: number;
  total: number;
  percentage: number;
  health: AttendanceHealth;
}

export function overallAttendance(records: readonly AttendanceRecord[]): AttendanceTotals {
  const present = records.filter((record) => countedAsPresent(record.status)).length;
  const percentage = attendancePercentage(present, records.length);
  return { present, total: records.length, percentage, health: attendanceHealth(percentage) };
}

/** Groups by subject code and orders the weakest subject first. */
export function summarizeAttendance(
  records: readonly AttendanceRecord[],
  source: DataSource = "demo",
): AttendanceSummary[] {
  const bySubject = new Map<string, { subjectName: string; present: number; total: number }>();

  for (const record of records) {
    const entry = bySubject.get(record.subjectCode) ?? {
      subjectName: record.subjectName,
      present: 0,
      total: 0,
    };
    entry.total += 1;
    if (countedAsPresent(record.status)) entry.present += 1;
    bySubject.set(record.subjectCode, entry);
  }

  return [...bySubject.entries()]
    .map(([subjectCode, entry]) => ({
      subjectCode,
      subjectName: entry.subjectName,
      present: entry.present,
      total: entry.total,
      percentage: attendancePercentage(entry.present, entry.total),
      health: attendanceHealth(attendancePercentage(entry.present, entry.total)),
      source,
    }))
    .sort(
      (a, b) =>
        a.percentage - b.percentage || a.subjectName.localeCompare(b.subjectName),
    );
}

export function isAtRisk(summary: AttendanceSummary): boolean {
  return summary.health !== "good";
}
