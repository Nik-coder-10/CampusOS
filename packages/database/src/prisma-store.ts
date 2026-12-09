import { Prisma, type AuditAction } from "@prisma/client";
import {
  reconcileReminders,
  type Assignment,
  type AssignmentStatus,
  type AttendanceImport,
  type AttendanceRecord,
  type DataSource,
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
import { getPrismaClient } from "./client.ts";
import { defaultPreference } from "./local-store.ts";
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

type Row = {
  attendance: import("@prisma/client").AttendanceRecord;
  import: import("@prisma/client").AttendanceImport;
  assignment: import("@prisma/client").Assignment;
  notice: import("@prisma/client").Notice;
  timetable: import("@prisma/client").TimetableEvent;
  exam: import("@prisma/client").ExaminationEvent;
  document: import("@prisma/client").DocumentAsset;
  submission: import("@prisma/client").SubmissionPreparation;
  reminder: import("@prisma/client").Reminder;
  preference: import("@prisma/client").ReminderPreference;
  notification: import("@prisma/client").InAppNotification;
};

function mapAttendance(row: Row["attendance"]): AttendanceRecord {
  return {
    id: row.id,
    userId: row.userId,
    importId: row.importId,
    subjectCode: row.subjectCode,
    subjectName: row.subjectName,
    date: row.date.toISOString().slice(0, 10),
    status: row.status as AttendanceRecord["status"],
    source: row.source as DataSource,
  };
}

function mapImport(row: Row["import"]): AttendanceImport {
  return {
    id: row.id,
    userId: row.userId,
    fileName: row.fileName,
    rowCount: row.rowCount,
    importedCount: row.importedCount,
    rejectedCount: row.rejectedCount,
    createdAt: row.createdAt.toISOString(),
    source: "imported",
  };
}

function mapAssignment(row: Row["assignment"]): Assignment {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    subjectCode: row.subjectCode,
    subjectName: row.subjectName,
    description: row.description,
    dueAt: row.dueAt.toISOString(),
    status: row.status as AssignmentStatus,
    maxFileSizeMb: row.maxFileSizeMb,
    allowedMimeTypes: row.allowedMimeTypes,
    source: row.source as DataSource,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapNotice(row: Row["notice"]): Notice {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    body: row.body,
    category: row.category as Notice["category"],
    publishedAt: row.publishedAt.toISOString(),
    isPinned: row.isPinned,
    isRead: row.isRead,
    isBookmarked: row.isBookmarked,
    attachmentPath: row.attachmentPath,
    attachmentName: row.attachmentName,
    source: row.source as DataSource,
  };
}

function mapTimetable(row: Row["timetable"]): TimetableEvent {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    subjectCode: row.subjectCode,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    location: row.location,
    instructor: row.instructor,
    kind: row.kind as TimetableEvent["kind"],
    source: row.source as DataSource,
  };
}

function mapExam(row: Row["exam"]): ExaminationEvent {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    subjectCode: row.subjectCode,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    venue: row.venue,
    source: row.source as DataSource,
  };
}

function mapDocument(row: Row["document"]): DocumentAsset {
  return {
    id: row.id,
    userId: row.userId,
    originalName: row.originalName,
    originalPath: row.originalPath,
    originalBytes: row.originalBytes,
    optimizedPath: row.optimizedPath,
    optimizedBytes: row.optimizedBytes,
    mimeType: row.mimeType,
    sha256: row.sha256,
    state: row.state as DocumentAsset["state"],
    errorMessage: row.errorMessage,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapSubmission(row: Row["submission"]): SubmissionPreparation {
  return {
    id: row.id,
    userId: row.userId,
    assignmentId: row.assignmentId,
    documentId: row.documentId,
    state: row.state as SubmissionPreparation["state"],
    constraintsChecked: row.constraintsChecked,
    erpConfirmation: row.erpConfirmation,
    erpSubmittedAt: row.erpSubmittedAt?.toISOString() ?? null,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapReminder(row: Row["reminder"]): Reminder {
  return {
    id: row.id,
    userId: row.userId,
    assignmentId: row.assignmentId,
    offsetMinutes: row.offsetMinutes,
    scheduledAt: row.scheduledAt.toISOString(),
    state: row.state as Reminder["state"],
    dedupeKey: row.dedupeKey,
    createdAt: row.createdAt.toISOString(),
    sentAt: row.sentAt?.toISOString() ?? null,
  };
}

function mapPreference(userId: string, row: Row["preference"] | null): ReminderPreference {
  if (!row) return defaultPreference(userId);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, updatedAt: _updatedAt, ...rest } = row;
  return rest;
}

function mapNotification(row: Row["notification"]): InAppNotification {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    body: row.body,
    assignmentId: row.assignmentId,
    reminderId: row.reminderId,
    readAt: row.readAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

const AUDIT_ACTIONS: readonly string[] = [
  "LOGIN", "LOGOUT", "ATTENDANCE_SYNC", "NOTICE_SYNC", "ASSIGNMENT_SYNC",
  "FILE_VALIDATE", "FILE_UPLOAD", "DOCUMENT_PROCESS", "ASSIGNMENT_CREATE",
  "ASSIGNMENT_UPDATE", "NOTICE_CREATE", "NOTICE_UPDATE", "TIMETABLE_CREATE",
  "TIMETABLE_UPDATE", "ATTENDANCE_IMPORT", "SUBMISSION_PREPARE",
  "SUBMISSION_CONFIRM", "REMINDER_SCHEDULE", "SETTINGS_UPDATE",
];

/** Production store. Requires DATABASE_URL and an applied migration. */
export class PrismaDataStore implements DataStore {
  async ensureUser(userId: string): Promise<void> {
    const prisma = getPrismaClient();
    await prisma.user.upsert({
      where: { email: `${userId}@local.campusos.demo` },
      create: {
        email: `${userId}@local.campusos.demo`,
        name: "Demo Student",
        id: userId,
      },
      update: {},
    });
  }

  async listAttendance(userId: string): Promise<AttendanceRecord[]> {
    const rows = await getPrismaClient().attendanceRecord.findMany({
      where: { userId },
      orderBy: { date: "desc" },
    });
    return rows.map(mapAttendance);
  }

  async addAttendance(
    userId: string,
    records: AttendanceRecord[],
    importInfo?: { fileName: string; rowCount: number; rejectedCount: number },
  ): Promise<{ records: AttendanceRecord[]; import: AttendanceImport | null }> {
    const prisma = getPrismaClient();
    return prisma.$transaction(async (tx) => {
      let importRow: Row["import"] | null = null;
      if (importInfo) {
        importRow = await tx.attendanceImport.create({
          data: {
            userId,
            fileName: importInfo.fileName,
            rowCount: importInfo.rowCount,
            importedCount: records.length,
            rejectedCount: importInfo.rejectedCount,
          },
        });
      }
      for (const record of records) {
        const date = new Date(`${record.date}T00:00:00.000Z`);
        await tx.attendanceRecord.upsert({
          where: {
            userId_subjectCode_date: { userId, subjectCode: record.subjectCode, date },
          },
          create: {
            userId,
            subjectCode: record.subjectCode,
            subjectName: record.subjectName,
            date,
            status: record.status,
            source: record.source,
            importId: importRow?.id,
          },
          update: {
            subjectName: record.subjectName,
            status: record.status,
            source: record.source,
            importId: importRow?.id,
          },
        });
      }
      return {
        records,
        import: importRow ? mapImport(importRow) : null,
      };
    });
  }

  async deleteAttendance(userId: string, id: string): Promise<boolean> {
    const result = await getPrismaClient().attendanceRecord.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  async listAttendanceImports(userId: string): Promise<AttendanceImport[]> {
    const rows = await getPrismaClient().attendanceImport.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapImport);
  }

  async listAssignments(userId: string): Promise<Assignment[]> {
    const rows = await getPrismaClient().assignment.findMany({
      where: { userId },
      orderBy: { dueAt: "asc" },
    });
    return rows.map(mapAssignment);
  }

  async createAssignment(userId: string, input: NewAssignment): Promise<Assignment> {
    const row = await getPrismaClient().assignment.create({
      data: { ...input, userId, dueAt: new Date(input.dueAt) },
    });
    return mapAssignment(row);
  }

  async updateAssignment(
    userId: string,
    id: string,
    patch: AssignmentPatch,
  ): Promise<Assignment | null> {
    const row = await getPrismaClient().assignment.updateMany({
      where: { id, userId },
      data: {
        ...patch,
        ...(patch.dueAt ? { dueAt: new Date(patch.dueAt) } : {}),
      },
    });
    if (row.count === 0) return null;
    const updated = await getPrismaClient().assignment.findFirst({ where: { id, userId } });
    return updated ? mapAssignment(updated) : null;
  }

  async deleteAssignment(userId: string, id: string): Promise<boolean> {
    const result = await getPrismaClient().assignment.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  async listNotices(userId: string): Promise<Notice[]> {
    const rows = await getPrismaClient().notice.findMany({
      where: { OR: [{ userId }, { userId: null }] },
      orderBy: { publishedAt: "desc" },
    });
    return rows.map(mapNotice);
  }

  async createNotice(userId: string, input: NewNotice): Promise<Notice> {
    const row = await getPrismaClient().notice.create({
      data: { ...input, userId, publishedAt: new Date(input.publishedAt) },
    });
    return mapNotice(row);
  }

  async updateNotice(userId: string, id: string, patch: NoticePatch): Promise<Notice | null> {
    const result = await getPrismaClient().notice.updateMany({ where: { id, userId }, data: patch });
    if (result.count === 0) return null;
    const updated = await getPrismaClient().notice.findFirst({ where: { id, userId } });
    return updated ? mapNotice(updated) : null;
  }

  async deleteNotice(userId: string, id: string): Promise<boolean> {
    const result = await getPrismaClient().notice.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  async listTimetable(userId: string): Promise<TimetableEvent[]> {
    const rows = await getPrismaClient().timetableEvent.findMany({
      where: { userId },
      orderBy: { startsAt: "asc" },
    });
    return rows.map(mapTimetable);
  }

  async createTimetable(userId: string, input: NewTimetableEvent): Promise<TimetableEvent> {
    const row = await getPrismaClient().timetableEvent.create({
      data: {
        ...input,
        userId,
        startsAt: new Date(input.startsAt),
        endsAt: new Date(input.endsAt),
      },
    });
    return mapTimetable(row);
  }

  async updateTimetable(
    userId: string,
    id: string,
    patch: TimetablePatch,
  ): Promise<TimetableEvent | null> {
    const result = await getPrismaClient().timetableEvent.updateMany({
      where: { id, userId },
      data: {
        ...patch,
        ...(patch.startsAt ? { startsAt: new Date(patch.startsAt) } : {}),
        ...(patch.endsAt ? { endsAt: new Date(patch.endsAt) } : {}),
      },
    });
    if (result.count === 0) return null;
    const updated = await getPrismaClient().timetableEvent.findFirst({ where: { id, userId } });
    return updated ? mapTimetable(updated) : null;
  }

  async deleteTimetable(userId: string, id: string): Promise<boolean> {
    const result = await getPrismaClient().timetableEvent.deleteMany({ where: { id, userId } });
    return result.count > 0;
  }

  async listExaminations(userId: string): Promise<ExaminationEvent[]> {
    const rows = await getPrismaClient().examinationEvent.findMany({
      where: { userId },
      orderBy: { startsAt: "asc" },
    });
    return rows.map(mapExam);
  }

  async createExamination(userId: string, input: NewExamination): Promise<ExaminationEvent> {
    const row = await getPrismaClient().examinationEvent.create({
      data: {
        ...input,
        userId,
        startsAt: new Date(input.startsAt),
        endsAt: new Date(input.endsAt),
      },
    });
    return mapExam(row);
  }

  async createDocument(userId: string, input: NewDocumentAsset): Promise<DocumentAsset> {
    const row = await getPrismaClient().documentAsset.create({ data: { ...input, userId } });
    return mapDocument(row);
  }

  async getDocument(userId: string, id: string): Promise<DocumentAsset | null> {
    const row = await getPrismaClient().documentAsset.findFirst({ where: { id, userId } });
    return row ? mapDocument(row) : null;
  }

  async listDocuments(userId: string): Promise<DocumentAsset[]> {
    const rows = await getPrismaClient().documentAsset.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapDocument);
  }

  async updateDocument(userId: string, id: string, patch: DocumentPatch): Promise<DocumentAsset | null> {
    const result = await getPrismaClient().documentAsset.updateMany({ where: { id, userId }, data: patch });
    if (result.count === 0) return null;
    const updated = await getPrismaClient().documentAsset.findFirst({ where: { id, userId } });
    return updated ? mapDocument(updated) : null;
  }

  async createSubmission(userId: string, input: NewSubmission): Promise<SubmissionPreparation> {
    const row = await getPrismaClient().submissionPreparation.create({ data: { ...input, userId } });
    return mapSubmission(row);
  }

  async getSubmission(userId: string, id: string): Promise<SubmissionPreparation | null> {
    const row = await getPrismaClient().submissionPreparation.findFirst({ where: { id, userId } });
    return row ? mapSubmission(row) : null;
  }

  async listSubmissions(userId: string): Promise<SubmissionPreparation[]> {
    const rows = await getPrismaClient().submissionPreparation.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapSubmission);
  }

  async updateSubmission(
    userId: string,
    id: string,
    patch: SubmissionPatch,
    assignmentStatus?: AssignmentStatus,
  ): Promise<SubmissionPreparation | null> {
    const prisma = getPrismaClient();
    return prisma.$transaction(async (tx) => {
      const result = await tx.submissionPreparation.updateMany({
        where: { id, userId },
        data: {
          ...patch,
          ...(patch.erpSubmittedAt ? { erpSubmittedAt: new Date(patch.erpSubmittedAt) } : {}),
        },
      });
      if (result.count === 0) return null;

      if (assignmentStatus) {
        const existing = await tx.submissionPreparation.findFirst({ where: { id, userId } });
        if (existing) {
          await tx.assignment.updateMany({
            where: { id: existing.assignmentId, userId },
            data: { status: assignmentStatus },
          });
        }
      }
      const updated = await tx.submissionPreparation.findFirst({ where: { id, userId } });
      return updated ? mapSubmission(updated) : null;
    });
  }

  async getReminderPreference(userId: string): Promise<ReminderPreference> {
    const row = await getPrismaClient().reminderPreference.findUnique({ where: { userId } });
    return mapPreference(userId, row);
  }

  async upsertReminderPreference(
    userId: string,
    patch: PreferencePatch,
  ): Promise<ReminderPreference> {
    const current = await this.getReminderPreference(userId);
    const next = { ...current, ...patch, userId };
    const { userId: owner, ...values } = next;
    await getPrismaClient().reminderPreference.upsert({
      where: { userId: owner },
      create: { ...values, userId: owner },
      update: values,
    });
    return next;
  }

  async listReminders(userId: string): Promise<Reminder[]> {
    const rows = await getPrismaClient().reminder.findMany({
      where: { userId },
      orderBy: { scheduledAt: "asc" },
    });
    return rows.map(mapReminder);
  }

  async listScheduledReminders(): Promise<Reminder[]> {
    const rows = await getPrismaClient().reminder.findMany({
      where: { state: "scheduled" },
      orderBy: { scheduledAt: "asc" },
    });
    return rows.map(mapReminder);
  }

  async syncReminders(userId: string, desired: ReminderPlanEntry[]): Promise<Reminder[]> {
    const prisma = getPrismaClient();
    const existing = await this.listReminders(userId);
    const plan = reconcileReminders(existing, desired);
    await prisma.$transaction(async (tx) => {
      if (plan.cancel.length > 0) {
        await tx.reminder.updateMany({
          where: { userId, dedupeKey: { in: plan.cancel } },
          data: { state: "cancelled" },
        });
      }
      for (const entry of plan.reactivate) {
        await tx.reminder.updateMany({
          where: { userId, dedupeKey: entry.dedupeKey },
          data: { state: "scheduled", scheduledAt: new Date(entry.scheduledAt), sentAt: null },
        });
      }
      if (plan.create.length > 0) {
        await tx.reminder.createMany({
          data: plan.create.map((entry) => ({
            userId,
            assignmentId: entry.assignmentId,
            offsetMinutes: entry.offsetMinutes,
            scheduledAt: new Date(entry.scheduledAt),
            dedupeKey: entry.dedupeKey,
          })),
        });
      }
      for (const entry of plan.keep) {
        await tx.reminder.updateMany({
          where: { userId, dedupeKey: entry.dedupeKey },
          data: { scheduledAt: new Date(entry.scheduledAt) },
        });
      }
    });
    return this.listReminders(userId);
  }

  async markReminderSent(userId: string, id: string): Promise<void> {
    await getPrismaClient().reminder.updateMany({
      where: { id, userId },
      data: { state: "sent", sentAt: new Date() },
    });
  }

  async cancelReminders(userId: string, dedupeKeys: string[]): Promise<void> {
    await getPrismaClient().reminder.updateMany({
      where: { userId, dedupeKey: { in: dedupeKeys } },
      data: { state: "cancelled" },
    });
  }

  async recordReminderDelivery(input: {
    userId: string;
    reminderId: string;
    channel: string;
    status: string;
    detail?: string | null;
  }): Promise<void> {
    await getPrismaClient().reminderDelivery.create({
      data: {
        reminderId: input.reminderId,
        channel: input.channel,
        status: input.status,
        detail: input.detail ?? null,
      },
    });
  }

  async listNotifications(userId: string): Promise<InAppNotification[]> {
    const rows = await getPrismaClient().inAppNotification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(mapNotification);
  }

  async createNotification(userId: string, input: NewNotification): Promise<InAppNotification> {
    const row = await getPrismaClient().inAppNotification.create({ data: { ...input, userId } });
    return mapNotification(row);
  }

  async markNotificationRead(userId: string, id: string): Promise<boolean> {
    const result = await getPrismaClient().inAppNotification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt: new Date() },
    });
    return result.count > 0;
  }

  async appendAudit(
    userId: string | null,
    action: string,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    if (!AUDIT_ACTIONS.includes(action)) {
      throw new Error(`Unsupported audit action: ${action}`);
    }
    await getPrismaClient().auditLog.create({
      data: {
        actorId: userId,
        action: action as AuditAction,
        metadata: metadata as Prisma.InputJsonValue,
      },
    });
  }
}
