export { getPrismaClient } from "./client.ts";
export { PrismaClient } from "@prisma/client";
export type {
  User,
  StudentProfile,
  AttendanceRecord,
  AttendanceImport,
  Notice,
  Assignment,
  TimetableEvent,
  ExaminationEvent,
  DocumentAsset,
  SubmissionPreparation,
  ReminderPreference,
  Reminder,
  ReminderDelivery,
  InAppNotification,
  SyncRun,
  AuditLog,
  ConnectionMetadata,
  Role,
  SyncState,
  AuditAction,
} from "@prisma/client";
export * from "./store.ts";
