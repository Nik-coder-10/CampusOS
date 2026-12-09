import type { Assignment, AssignmentStatus } from "../domain.ts";

export const MS_PER_DAY = 86_400_000;

export type DeadlineUrgency = "overdue" | "today" | "soon" | "later";

/** Whole days between now and a deadline. Negative means overdue. */
export function daysUntil(dueAt: string, now: Date = new Date()): number {
  const due = new Date(dueAt).getTime();
  if (Number.isNaN(due)) return Number.NaN;
  return Math.floor((due - now.getTime()) / MS_PER_DAY);
}

export function deadlineUrgency(dueAt: string, now: Date = new Date()): DeadlineUrgency {
  const days = daysUntil(dueAt, now);
  if (Number.isNaN(days)) return "later";
  if (days < 0) return "overdue";
  if (days === 0) return "today";
  if (days <= 7) return "soon";
  return "later";
}

export function isDueSoon(dueAt: string, now: Date = new Date(), days = 7): boolean {
  const remaining = daysUntil(dueAt, now);
  return !Number.isNaN(remaining) && remaining >= 0 && remaining <= days;
}

export function sortAssignmentsByDeadline(
  assignments: readonly Assignment[],
): Assignment[] {
  return [...assignments].sort(
    (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
  );
}

export function filterAssignments(
  assignments: readonly Assignment[],
  status?: AssignmentStatus,
): Assignment[] {
  return status
    ? assignments.filter((assignment) => assignment.status === status)
    : [...assignments];
}

/** Includes overdue work; useful for the assignments page. */
export function pendingAssignments(
  assignments: readonly Assignment[],
): Assignment[] {
  return sortAssignmentsByDeadline(
    assignments.filter((assignment) => assignment.status === "pending"),
  );
}

/** Excludes overdue work; used by the "upcoming deadlines" dashboard card. */
export function upcomingDeadlines(
  assignments: readonly Assignment[],
  now: Date = new Date(),
  limit = 5,
): Assignment[] {
  return pendingAssignments(assignments)
    .filter((assignment) => new Date(assignment.dueAt).getTime() >= now.getTime())
    .slice(0, limit);
}
