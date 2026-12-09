import type { ReminderPreference, ReminderState } from "../domain.ts";

export const KOLKATA_TIME_ZONE = "Asia/Kolkata";
export const REMINDER_OFFSETS_MINUTES = [10080, 4320, 1440, 60] as const;
export type ReminderOffset = (typeof REMINDER_OFFSETS_MINUTES)[number];

const LABELS: Record<ReminderOffset, string> = {
  10080: "7 days before",
  4320: "3 days before",
  1440: "24 hours before",
  60: "1 hour before",
};

const MINUTE_MS = 60_000;

export interface ReminderSlot {
  offsetMinutes: ReminderOffset;
  scheduledAt: string;
  label: string;
}

export function formatInTimeZone(iso: string, timeZone = KOLKATA_TIME_ZONE): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

/** Offsets are absolute durations; IST has no DST, so local and UTC math agree. */
export function computeReminderSlots(
  dueAtIso: string,
  offsets: readonly ReminderOffset[] = REMINDER_OFFSETS_MINUTES,
): ReminderSlot[] {
  const due = new Date(dueAtIso).getTime();
  if (Number.isNaN(due)) throw new Error("Invalid assignment deadline");
  return offsets.map((offsetMinutes) => ({
    offsetMinutes,
    scheduledAt: new Date(due - offsetMinutes * MINUTE_MS).toISOString(),
    label: LABELS[offsetMinutes] ?? `${offsetMinutes} minutes before`,
  }));
}

export function reminderDedupeKey(
  userId: string,
  assignmentId: string,
  dueAtIso: string,
  offsetMinutes: number,
): string {
  return `${userId}:${assignmentId}:${new Date(dueAtIso).toISOString()}:${offsetMinutes}`;
}

export interface ReminderPlanEntry extends ReminderSlot {
  userId: string;
  assignmentId: string;
  dedupeKey: string;
}

export function enabledOffsets(preferences: ReminderPreference): ReminderOffset[] {
  const offsets: ReminderOffset[] = [];
  if (preferences.days7) offsets.push(10080);
  if (preferences.days3) offsets.push(4320);
  if (preferences.hours24) offsets.push(1440);
  if (preferences.hours1) offsets.push(60);
  return offsets;
}

export function buildReminderPlan(
  userId: string,
  assignmentId: string,
  dueAtIso: string,
  preferences: ReminderPreference,
): ReminderPlanEntry[] {
  if (!preferences.enabled) return [];
  return computeReminderSlots(dueAtIso, enabledOffsets(preferences)).map((slot) => ({
    ...slot,
    userId,
    assignmentId,
    dedupeKey: reminderDedupeKey(userId, assignmentId, dueAtIso, slot.offsetMinutes),
  }));
}

export type ExistingReminder = Pick<ReminderStateRecord, "dedupeKey" | "scheduledAt" | "state">;

interface ReminderStateRecord {
  dedupeKey: string;
  scheduledAt: string;
  state: ReminderState;
}

export interface ReminderReconciliation {
  keep: ReminderPlanEntry[];
  reactivate: ReminderPlanEntry[];
  create: ReminderPlanEntry[];
  cancel: string[];
}

/**
 * Diffs desired reminders against persisted ones. Unique dedupe keys stop
 * duplicates; a changed deadline cancels old keys and creates new ones.
 */
export function reconcileReminders(
  existing: readonly ExistingReminder[],
  desired: readonly ReminderPlanEntry[],
): ReminderReconciliation {
  const byKey = new Map(existing.map((item) => [item.dedupeKey, item]));
  const desiredKeys = new Set(desired.map((item) => item.dedupeKey));
  const result: ReminderReconciliation = { keep: [], reactivate: [], create: [], cancel: [] };

  for (const item of desired) {
    const current = byKey.get(item.dedupeKey);
    if (!current) {
      result.create.push(item);
    } else if (current.state === "cancelled" || current.state === "skipped") {
      result.reactivate.push(item);
    } else {
      result.keep.push(item);
    }
  }
  for (const item of existing) {
    if (!desiredKeys.has(item.dedupeKey) && item.state === "scheduled") {
      result.cancel.push(item.dedupeKey);
    }
  }
  return result;
}

export function isReminderDue(scheduledAt: string, now: Date = new Date()): boolean {
  const scheduled = new Date(scheduledAt).getTime();
  return !Number.isNaN(scheduled) && scheduled <= now.getTime();
}
