import { getDataStore } from "@campusos/database";
import { getRequestUserId } from "@/lib/auth/session";

/** Server-side composition of all student-owned records for a single user. */
export async function getUserData() {
  const userId = await getRequestUserId();
  const store = getDataStore();
  const [attendance, imports, assignments, notices, timetable, examinations, documents, submissions, preferences, reminders, notifications] =
    await Promise.all([
      store.listAttendance(userId),
      store.listAttendanceImports(userId),
      store.listAssignments(userId),
      store.listNotices(userId),
      store.listTimetable(userId),
      store.listExaminations(userId),
      store.listDocuments(userId),
      store.listSubmissions(userId),
      store.getReminderPreference(userId),
      store.listReminders(userId),
      store.listNotifications(userId),
    ]);

  return {
    userId,
    attendance,
    imports,
    assignments,
    notices,
    timetable,
    examinations,
    documents,
    submissions,
    preferences,
    reminders,
    notifications,
  };
}
