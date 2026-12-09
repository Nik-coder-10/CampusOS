import type { AttendanceRecord, AttendanceSummary, DataSource } from "../domain.ts";
import { attendancePercentage, summarizeAttendance } from "./attendance.ts";

/** Targets the university communicates to students. */
export const ATTENDANCE_TARGETS = [75, 80, 85] as const;
export type AttendanceTarget = (typeof ATTENDANCE_TARGETS)[number];

/**
 * Minimum number of consecutive attended classes required to reach a target.
 * Returns 0 when the target is already met, or null when it is impossible
 * within `maxClasses` (or the target is 100% and current attendance is below).
 */
export function classesNeededForTarget(
  present: number,
  total: number,
  target: number,
  maxClasses = 1000,
): number | null {
  if (target <= 0) return 0;
  if (target >= 100) return attendancePercentage(present, total) >= 100 ? 0 : null;
  if (attendancePercentage(present, total) >= target) return 0;

  const needed = Math.ceil((target * total - 100 * present) / (100 - target));
  if (!Number.isFinite(needed) || needed < 0) return null;
  return needed > maxClasses ? null : needed;
}

/** Percentage after attending (or missing) a number of future classes. */
export function projectedAttendance(
  present: number,
  total: number,
  attendedNext: number,
  totalNext = attendedNext,
): number {
  return attendancePercentage(present + attendedNext, total + totalNext);
}

export interface SubjectProjection {
  subject: AttendanceSummary;
  targets: Record<AttendanceTarget, number | null>;
  /** True when the subject is below the 75% university threshold. */
  shortage: boolean;
}

export function attendanceProjections(
  records: readonly AttendanceRecord[],
  targets: readonly AttendanceTarget[] = ATTENDANCE_TARGETS,
  source: DataSource = "imported",
): SubjectProjection[] {
  const summaries = summarizeAttendance(records, source);
  return summaries.map((subject) => {
    const result = {} as Record<AttendanceTarget, number | null>;
    for (const target of targets) {
      result[target] = classesNeededForTarget(subject.present, subject.total, target);
    }
    return {
      subject,
      targets: result,
      shortage: (result[75] ?? 0) > 0,
    };
  });
}
