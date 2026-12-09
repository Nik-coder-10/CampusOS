import type { DataStore } from "@campusos/database";
import { sendPushToUser } from "@campusos/push";
import {
  buildReminderPlan,
  formatInTimeZone,
  isReminderDue,
  type Reminder,
} from "@campusos/shared-types";

/** Rebuilds a user's reminder plan from their current assignments and preferences. */
export async function scheduleRemindersForUser(
  store: DataStore,
  userId: string,
): Promise<Reminder[]> {
  const assignments = await store.listAssignments(userId);
  const preferences = await store.getReminderPreference(userId);
  const active = assignments.filter(
    (assignment) =>
      assignment.status === "pending" ||
      assignment.status === "in_progress" ||
      assignment.status === "prepared" ||
      assignment.status === "overdue",
  );
  const desired = active.flatMap((assignment) =>
    buildReminderPlan(userId, assignment.id, assignment.dueAt, preferences),
  );
  return store.syncReminders(userId, desired);
}

export interface DispatchResult {
  reminderId: string;
  userId: string;
  notificationId: string | null;
}

/**
 * Server-side dispatch. Called by BullMQ jobs (or a local fallback worker),
 * never by browser timers. Unique dedupe keys prevent double delivery.
 */
export async function dispatchDueReminders(
  store: DataStore,
  now: Date = new Date(),
): Promise<DispatchResult[]> {
  const scheduled = await store.listScheduledReminders();
  const due = scheduled.filter((reminder) => isReminderDue(reminder.scheduledAt, now));
  const results: DispatchResult[] = [];

  for (const reminder of due) {
    const assignments = await store.listAssignments(reminder.userId);
    const assignment = assignments.find((item) => item.id === reminder.assignmentId);
    if (!assignment) {
      await store.cancelReminders(reminder.userId, [reminder.dedupeKey]);
      continue;
    }

    const preferences = await store.getReminderPreference(reminder.userId);
    let notificationId: string | null = null;
    if (preferences.enabled && preferences.inApp) {
      const notification = await store.createNotification(reminder.userId, {
        title: `Deadline reminder: ${assignment.title}`,
        body: `${formatInTimeZone(assignment.dueAt, preferences.timeZone)} (Asia/Kolkata). Submit manually through the official ERP.`,
        assignmentId: assignment.id,
        reminderId: reminder.id,
      });
      notificationId = notification.id;
      await store.recordReminderDelivery({
        userId: reminder.userId,
        reminderId: reminder.id,
        channel: "in-app",
        status: "sent",
      });
    }

    // Web Push is optional; unconfigured VAPID keys must not stop in-app alerts.
    try {
      await sendPushToUser(
        reminder.userId,
        {
          title: `Deadline reminder: ${assignment.title}`,
          body: `Due ${formatInTimeZone(assignment.dueAt, preferences.timeZone)} (Asia/Kolkata). Submit manually through the official ERP.`,
          url: "/assignments",
        },
        { reminderId: reminder.id },
      );
    } catch {
      // Push disabled or unavailable — in-app delivery already succeeded.
    }

    await store.markReminderSent(reminder.userId, reminder.id);
    results.push({ reminderId: reminder.id, userId: reminder.userId, notificationId });
  }

  return results;
}
