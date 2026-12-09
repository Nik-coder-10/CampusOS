import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  createAuditEvent,
  reconcileReminders,
  type Assignment,
  type AttendanceImport,
  type AttendanceRecord,
  type AuditEvent,
  type DocumentAsset,
  type ExaminationEvent,
  type InAppNotification,
  type Notice,
  type Reminder,
  type ReminderPlanEntry,
  type ReminderPreference,
  type SubmissionPreparation,
  type TimetableEvent,
} from "@campusos/shared-types";
import type {
  AssignmentPatch,
  DataStore,
  DocumentPatch,
  NewAssignment,
  NewDocumentAsset,
  NewExamination,
  NewNotice,
  NewNotification,
  NewSubmission,
  NewTimetableEvent,
  NoticePatch,
  PreferencePatch,
  SubmissionPatch,
  TimetablePatch,
} from "./store-types.ts";

interface UserBucket {
  attendance: AttendanceRecord[];
  imports: AttendanceImport[];
  assignments: Assignment[];
  notices: Notice[];
  timetable: TimetableEvent[];
  examinations: ExaminationEvent[];
  documents: DocumentAsset[];
  submissions: SubmissionPreparation[];
  reminders: Reminder[];
  deliveries: Array<{
    id: string;
    reminderId: string;
    channel: string;
    status: string;
    detail: string | null;
    attemptedAt: string;
  }>;
  preference: ReminderPreference | null;
  notifications: InAppNotification[];
  audits: AuditEvent[];
}

interface LocalState {
  users: Record<string, UserBucket>;
}

export function defaultPreference(userId: string): ReminderPreference {
  return {
    userId,
    timeZone: "Asia/Kolkata",
    enabled: true,
    days7: true,
    days3: true,
    hours24: true,
    hours1: true,
    inApp: true,
    webPush: false,
  };
}

function emptyBucket(): UserBucket {
  return {
    attendance: [],
    imports: [],
    assignments: [],
    notices: [],
    timetable: [],
    examinations: [],
    documents: [],
    submissions: [],
    reminders: [],
    deliveries: [],
    preference: null,
    notifications: [],
    audits: [],
  };
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function newId(prefix: string): string {
  const random = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  return `${prefix}-${random}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Development fallback used only when DATABASE_URL is not configured.
 * Data lives in a gitignored JSON file, is scoped by userId, and is never a
 * source of verified ERP information. Not suitable for multi-process production.
 */
export class LocalJsonStore implements DataStore {
  private readonly filePath: string;
  private writeQueue: Promise<void> = Promise.resolve();
  private cache: LocalState | null = null;

  constructor(dataDir = process.env.CAMPUSOS_DATA_DIR ?? path.join(process.cwd(), ".local-data")) {
    this.filePath = path.join(dataDir, "store.json");
  }

  private async load(): Promise<LocalState> {
    if (this.cache) return this.cache;
    try {
      const text = await readFile(this.filePath, "utf8");
      const parsed: unknown = JSON.parse(text);
      if (typeof parsed !== "object" || parsed === null || !("users" in parsed)) {
        throw new Error("Local data file has an unexpected shape");
      }
      this.cache = parsed as LocalState;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        this.cache = { users: {} };
      } else {
        throw error;
      }
    }
    return this.cache;
  }

  private async save(state: LocalState): Promise<void> {
    this.cache = state;
    this.writeQueue = this.writeQueue.then(async () => {
      await mkdir(path.dirname(this.filePath), { recursive: true });
      const temp = `${this.filePath}.${process.pid}.tmp`;
      await writeFile(temp, JSON.stringify(state, null, 2), "utf8");
      await rename(temp, this.filePath);
    });
    await this.writeQueue;
  }

  private async mutate<T>(userId: string, action: (bucket: UserBucket) => T): Promise<T> {
    const state = await this.load();
    const bucket = state.users[userId] ?? emptyBucket();
    state.users[userId] = bucket;
    const result = action(bucket);
    await this.save(state);
    return clone(result);
  }

  async ensureUser(): Promise<void> {
    await this.mutate("__bootstrap__", () => undefined);
  }

  async listAttendance(userId: string): Promise<AttendanceRecord[]> {
    const state = await this.load();
    return clone(state.users[userId]?.attendance ?? []);
  }

  async addAttendance(
    userId: string,
    records: AttendanceRecord[],
    importInfo?: { fileName: string; rowCount: number; rejectedCount: number },
  ): Promise<{ records: AttendanceRecord[]; import: AttendanceImport | null }> {
    return this.mutate(userId, (bucket) => {
      let importRecord: AttendanceImport | null = null;
      if (importInfo) {
        importRecord = {
          id: newId("imp"),
          userId,
          fileName: importInfo.fileName,
          rowCount: importInfo.rowCount,
          importedCount: records.length,
          rejectedCount: importInfo.rejectedCount,
          createdAt: nowIso(),
          source: "imported",
        };
        bucket.imports.unshift(importRecord);
      }
      for (const record of records) {
        const index = bucket.attendance.findIndex(
          (item) =>
            item.subjectCode === record.subjectCode && item.date === record.date,
        );
        const stored = { ...record, userId, importId: importRecord?.id ?? null };
        if (index >= 0) bucket.attendance[index] = stored;
        else bucket.attendance.push(stored);
      }
      bucket.attendance.sort((a, b) => b.date.localeCompare(a.date));
      return { records, import: importRecord };
    });
  }

  async deleteAttendance(userId: string, id: string): Promise<boolean> {
    return this.mutate(userId, (bucket) => {
      const before = bucket.attendance.length;
      bucket.attendance = bucket.attendance.filter((item) => item.id !== id);
      return bucket.attendance.length !== before;
    });
  }

  async listAttendanceImports(userId: string): Promise<AttendanceImport[]> {
    const state = await this.load();
    return clone(state.users[userId]?.imports ?? []);
  }

  async listAssignments(userId: string): Promise<Assignment[]> {
    const state = await this.load();
    return clone(state.users[userId]?.assignments ?? []);
  }

  async createAssignment(userId: string, input: NewAssignment): Promise<Assignment> {
    return this.mutate(userId, (bucket) => {
      const record: Assignment = {
        ...input,
        id: newId("asg"),
        createdAt: nowIso(),
        updatedAt: nowIso(),
        userId,
      };
      bucket.assignments.push(record);
      return record;
    });
  }

  async updateAssignment(
    userId: string,
    id: string,
    patch: AssignmentPatch,
  ): Promise<Assignment | null> {
    return this.mutate(userId, (bucket) => {
      const record = bucket.assignments.find((item) => item.id === id);
      if (!record) return null;
      Object.assign(record, patch, { updatedAt: nowIso() });
      return record;
    });
  }

  async deleteAssignment(userId: string, id: string): Promise<boolean> {
    return this.mutate(userId, (bucket) => {
      const before = bucket.assignments.length;
      bucket.assignments = bucket.assignments.filter((item) => item.id !== id);
      bucket.reminders = bucket.reminders.filter((item) => item.assignmentId !== id);
      bucket.submissions = bucket.submissions.filter((item) => item.assignmentId !== id);
      return bucket.assignments.length !== before;
    });
  }

  async listNotices(userId: string): Promise<Notice[]> {
    const state = await this.load();
    return clone(state.users[userId]?.notices ?? []);
  }

  async createNotice(userId: string, input: NewNotice): Promise<Notice> {
    return this.mutate(userId, (bucket) => {
      const record: Notice = {
        ...input,
        id: newId("not"),
        userId,
        isRead: false,
        isBookmarked: false,
        attachmentPath: input.attachmentPath ?? null,
        attachmentName: input.attachmentName ?? null,
      };
      bucket.notices.unshift(record);
      return record;
    });
  }

  async updateNotice(userId: string, id: string, patch: NoticePatch): Promise<Notice | null> {
    return this.mutate(userId, (bucket) => {
      const record = bucket.notices.find((item) => item.id === id);
      if (!record) return null;
      Object.assign(record, patch);
      return record;
    });
  }

  async deleteNotice(userId: string, id: string): Promise<boolean> {
    return this.mutate(userId, (bucket) => {
      const before = bucket.notices.length;
      bucket.notices = bucket.notices.filter((item) => item.id !== id);
      return bucket.notices.length !== before;
    });
  }

  async listTimetable(userId: string): Promise<TimetableEvent[]> {
    const state = await this.load();
    return clone(state.users[userId]?.timetable ?? []);
  }

  async createTimetable(userId: string, input: NewTimetableEvent): Promise<TimetableEvent> {
    return this.mutate(userId, (bucket) => {
      const record: TimetableEvent = { ...input, id: newId("tt"), userId };
      bucket.timetable.push(record);
      return record;
    });
  }

  async updateTimetable(
    userId: string,
    id: string,
    patch: TimetablePatch,
  ): Promise<TimetableEvent | null> {
    return this.mutate(userId, (bucket) => {
      const record = bucket.timetable.find((item) => item.id === id);
      if (!record) return null;
      Object.assign(record, patch);
      return record;
    });
  }

  async deleteTimetable(userId: string, id: string): Promise<boolean> {
    return this.mutate(userId, (bucket) => {
      const before = bucket.timetable.length;
      bucket.timetable = bucket.timetable.filter((item) => item.id !== id);
      return bucket.timetable.length !== before;
    });
  }

  async listExaminations(userId: string): Promise<ExaminationEvent[]> {
    const state = await this.load();
    return clone(state.users[userId]?.examinations ?? []);
  }

  async createExamination(userId: string, input: NewExamination): Promise<ExaminationEvent> {
    return this.mutate(userId, (bucket) => {
      const record: ExaminationEvent = { ...input, id: newId("exam"), userId };
      bucket.examinations.push(record);
      return record;
    });
  }

  async createDocument(userId: string, input: NewDocumentAsset): Promise<DocumentAsset> {
    return this.mutate(userId, (bucket) => {
      const record: DocumentAsset = {
        ...input,
        id: newId("doc"),
        userId,
        errorMessage: input.errorMessage ?? null,
        optimizedPath: null,
        optimizedBytes: null,
        createdAt: nowIso(),
      };
      bucket.documents.unshift(record);
      return record;
    });
  }

  async getDocument(userId: string, id: string): Promise<DocumentAsset | null> {
    const state = await this.load();
    return clone(state.users[userId]?.documents.find((item) => item.id === id) ?? null);
  }

  async listDocuments(userId: string): Promise<DocumentAsset[]> {
    const state = await this.load();
    return clone(state.users[userId]?.documents ?? []);
  }

  async updateDocument(userId: string, id: string, patch: DocumentPatch): Promise<DocumentAsset | null> {
    return this.mutate(userId, (bucket) => {
      const record = bucket.documents.find((item) => item.id === id);
      if (!record) return null;
      Object.assign(record, patch);
      return record;
    });
  }

  async createSubmission(userId: string, input: NewSubmission): Promise<SubmissionPreparation> {
    return this.mutate(userId, (bucket) => {
      const timestamp = nowIso();
      const record: SubmissionPreparation = {
        ...input,
        id: newId("prep"),
        userId,
        note: input.note ?? null,
        erpConfirmation: null,
        erpSubmittedAt: null,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      bucket.submissions.unshift(record);
      return record;
    });
  }

  async getSubmission(userId: string, id: string): Promise<SubmissionPreparation | null> {
    const state = await this.load();
    return clone(state.users[userId]?.submissions.find((item) => item.id === id) ?? null);
  }

  async listSubmissions(userId: string): Promise<SubmissionPreparation[]> {
    const state = await this.load();
    return clone(state.users[userId]?.submissions ?? []);
  }

  async updateSubmission(
    userId: string,
    id: string,
    patch: SubmissionPatch,
    assignmentStatus?: Assignment["status"],
  ): Promise<SubmissionPreparation | null> {
    return this.mutate(userId, (bucket) => {
      const record = bucket.submissions.find((item) => item.id === id);
      if (!record) return null;
      Object.assign(record, patch, { updatedAt: nowIso() });
      const assignment = bucket.assignments.find((item) => item.id === record.assignmentId);
      if (assignment && assignmentStatus) {
        assignment.status = assignmentStatus;
        assignment.updatedAt = nowIso();
      }
      return record;
    });
  }

  async getReminderPreference(userId: string): Promise<ReminderPreference> {
    const state = await this.load();
    return clone(state.users[userId]?.preference ?? defaultPreference(userId));
  }

  async upsertReminderPreference(
    userId: string,
    patch: PreferencePatch,
  ): Promise<ReminderPreference> {
    return this.mutate(userId, (bucket) => {
      bucket.preference = { ...(bucket.preference ?? defaultPreference(userId)), ...patch, userId };
      return bucket.preference;
    });
  }

  async listReminders(userId: string): Promise<Reminder[]> {
    const state = await this.load();
    return clone(state.users[userId]?.reminders ?? []);
  }

  async listScheduledReminders(): Promise<Reminder[]> {
    const state = await this.load();
    return clone(
      Object.values(state.users).flatMap((bucket) =>
        bucket.reminders.filter((item) => item.state === "scheduled"),
      ),
    );
  }

  async syncReminders(userId: string, desired: ReminderPlanEntry[]): Promise<Reminder[]> {
    return this.mutate(userId, (bucket) => {
      const reconciliation = reconcileReminders(bucket.reminders, desired);
      const byKey = new Map(desired.map((entry) => [entry.dedupeKey, entry]));

      for (const key of reconciliation.cancel) {
        const reminder = bucket.reminders.find((item) => item.dedupeKey === key);
        if (reminder) reminder.state = "cancelled";
      }
      for (const entry of reconciliation.reactivate) {
        const reminder = bucket.reminders.find((item) => item.dedupeKey === entry.dedupeKey);
        if (reminder) {
          reminder.state = "scheduled";
          reminder.scheduledAt = entry.scheduledAt;
          reminder.sentAt = null;
        }
      }
      for (const entry of [...reconciliation.create, ...reconciliation.keep]) {
        const found = bucket.reminders.find((item) => item.dedupeKey === entry.dedupeKey);
        if (found) {
          found.scheduledAt = entry.scheduledAt;
          continue;
        }
        bucket.reminders.push({
          id: newId("rem"),
          userId,
          assignmentId: entry.assignmentId,
          offsetMinutes: entry.offsetMinutes,
          scheduledAt: entry.scheduledAt,
          state: "scheduled",
          dedupeKey: byKey.get(entry.dedupeKey)!.dedupeKey,
          createdAt: nowIso(),
          sentAt: null,
        });
      }
      return bucket.reminders;
    });
  }

  async markReminderSent(userId: string, id: string): Promise<void> {
    await this.mutate(userId, (bucket) => {
      const reminder = bucket.reminders.find((item) => item.id === id);
      if (reminder) {
        reminder.state = "sent";
        reminder.sentAt = nowIso();
      }
    });
  }

  async cancelReminders(userId: string, dedupeKeys: string[]): Promise<void> {
    await this.mutate(userId, (bucket) => {
      const keys = new Set(dedupeKeys);
      for (const reminder of bucket.reminders) {
        if (keys.has(reminder.dedupeKey)) reminder.state = "cancelled";
      }
    });
  }

  async recordReminderDelivery(input: {
    userId: string;
    reminderId: string;
    channel: string;
    status: string;
    detail?: string | null;
  }): Promise<void> {
    await this.mutate(input.userId, (bucket) => {
      bucket.deliveries.push({
        id: newId("del"),
        reminderId: input.reminderId,
        channel: input.channel,
        status: input.status,
        detail: input.detail ?? null,
        attemptedAt: nowIso(),
      });
    });
  }

  async listNotifications(userId: string): Promise<InAppNotification[]> {
    const state = await this.load();
    return clone(state.users[userId]?.notifications ?? []);
  }

  async createNotification(userId: string, input: NewNotification): Promise<InAppNotification> {
    return this.mutate(userId, (bucket) => {
      const record: InAppNotification = {
        id: newId("ntf"),
        userId,
        title: input.title,
        body: input.body,
        assignmentId: input.assignmentId ?? null,
        reminderId: input.reminderId ?? null,
        readAt: null,
        createdAt: nowIso(),
      };
      bucket.notifications.unshift(record);
      return record;
    });
  }

  async markNotificationRead(userId: string, id: string): Promise<boolean> {
    return this.mutate(userId, (bucket) => {
      const notification = bucket.notifications.find((item) => item.id === id);
      if (!notification || notification.readAt) return false;
      notification.readAt = nowIso();
      return true;
    });
  }

  async appendAudit(
    userId: string | null,
    action: string,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    await this.mutate(userId ?? "__system__", (bucket) => {
      bucket.audits.unshift(createAuditEvent({ action, actorId: userId, metadata }));
    });
  }
}
