import { getDataStore } from "@campusos/database";
import { requirePageUser } from "@/lib/auth/session";

/** Server-side composition of all student-owned records for the signed-in user. */
export async function getUserData() {
  const user = await requirePageUser();
  const userId = user.id;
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
    user,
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
