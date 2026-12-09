import { z } from "zod";

/**
 * Domain vocabulary shared by every ERP connector and the web app.
 *
 * `source` is mandatory on every record. The UI uses it to make it impossible
 * to present demo data as if it came from the university ERP.
 */
export const dataSourceSchema = z.enum(["demo", "manual", "imported", "erp-live"]);
export type DataSource = z.infer<typeof dataSourceSchema>;

export const attendanceStatusSchema = z.enum(["present", "absent", "late", "excused"]);
export type AttendanceStatus = z.infer<typeof attendanceStatusSchema>;

export const attendanceHealthSchema = z.enum(["good", "warning", "critical"]);
export type AttendanceHealth = z.infer<typeof attendanceHealthSchema>;

export const studentProfileSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  program: z.string(),
  semester: z.number().int().positive(),
  enrollmentNumber: z.string(),
  email: z.string().email(),
  source: dataSourceSchema,
});
export type StudentProfile = z.infer<typeof studentProfileSchema>;

export const attendanceRecordSchema = z.object({
  id: z.string(),
  subjectCode: z.string(),
  subjectName: z.string(),
  /** ISO-8601 date (YYYY-MM-DD). */
  date: z.string(),
  status: attendanceStatusSchema,
  source: dataSourceSchema,
  /** Set by persistence; absent on connector-provided demo records. */
  userId: z.string().optional(),
  importId: z.string().nullable().optional(),
});
export type AttendanceRecord = z.infer<typeof attendanceRecordSchema>;

export const attendanceSummarySchema = z.object({
  subjectCode: z.string(),
  subjectName: z.string(),
  present: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  percentage: z.number(),
  health: attendanceHealthSchema,
  source: dataSourceSchema,
});
export type AttendanceSummary = z.infer<typeof attendanceSummarySchema>;

export const noticeCategorySchema = z.enum([
  "academic",
  "administrative",
  "exam",
  "event",
  "placement",
]);
export type NoticeCategory = z.infer<typeof noticeCategorySchema>;

export const noticeSchema = z.object({
  id: z.string(),
  userId: z.string().nullable().optional(),
  title: z.string(),
  body: z.string(),
  category: noticeCategorySchema,
  publishedAt: z.string(),
  isPinned: z.boolean(),
  isRead: z.boolean().default(false),
  isBookmarked: z.boolean().default(false),
  attachmentPath: z.string().nullable().default(null),
  attachmentName: z.string().nullable().default(null),
  source: dataSourceSchema,
});
export type Notice = z.infer<typeof noticeSchema>;

export const assignmentStatusSchema = z.enum([
  "pending",
  "in_progress",
  "prepared",
  "submitted",
  "overdue",
  "graded",
]);
export type AssignmentStatus = z.infer<typeof assignmentStatusSchema>;

export const assignmentSchema = z.object({
  id: z.string(),
  userId: z.string().optional(),
  title: z.string(),
  subjectCode: z.string(),
  subjectName: z.string(),
  description: z.string(),
  /** ISO-8601 timestamp. */
  dueAt: z.string(),
  status: assignmentStatusSchema,
  maxFileSizeMb: z.number().positive(),
  allowedMimeTypes: z.array(z.string()),
  source: dataSourceSchema,
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});
export type Assignment = z.infer<typeof assignmentSchema>;

export const timetableEventSchema = z.object({
  id: z.string(),
  userId: z.string().optional(),
  title: z.string(),
  subjectCode: z.string().nullable(),
  startsAt: z.string(),
  endsAt: z.string(),
  location: z.string(),
  instructor: z.string().nullable().optional(),
  kind: z.enum(["class", "lab", "exam", "event"]),
  source: dataSourceSchema,
});
export type TimetableEvent = z.infer<typeof timetableEventSchema>;

export const examinationEventSchema = z.object({
  id: z.string(),
  userId: z.string().optional(),
  title: z.string(),
  subjectCode: z.string().nullable(),
  startsAt: z.string(),
  endsAt: z.string(),
  venue: z.string(),
  source: dataSourceSchema,
});
export type ExaminationEvent = z.infer<typeof examinationEventSchema>;

export const syncStateSchema = z.enum(["demo", "idle", "syncing", "success", "error"]);
export type SyncState = z.infer<typeof syncStateSchema>;

export const syncStatusSchema = z.object({
  state: syncStateSchema,
  message: z.string(),
  lastSyncedAt: z.string().nullable(),
  nextSyncedAt: z.string().nullable(),
  source: dataSourceSchema,
});
export type SyncStatus = z.infer<typeof syncStatusSchema>;

export const connectorCapabilitiesSchema = z.object({
  // Legacy flags retained so milestone-1 consumers keep working.
  authentication: z.boolean(),
  profile: z.boolean(),
  attendance: z.boolean(),
  notices: z.boolean(),
  assignments: z.boolean(),
  submission: z.boolean(),
  timetable: z.boolean(),
  examinations: z.boolean(),
  // Explicit live-integration reporting required by milestone 2.
  supportsAuthentication: z.boolean(),
  supportsAttendanceSync: z.boolean(),
  supportsNoticeSync: z.boolean(),
  supportsAssignmentSync: z.boolean(),
  supportsAssignmentSubmission: z.boolean(),
  supportsTimetableSync: z.boolean(),
  supportsExamSync: z.boolean(),
});
export type ConnectorCapabilities = z.infer<typeof connectorCapabilitiesSchema>;

export const connectorModeSchema = z.enum(["demo", "live"]);
export type ConnectorMode = z.infer<typeof connectorModeSchema>;

export const attendanceQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  subjectCode: z.string().optional(),
});
export type AttendanceQuery = z.infer<typeof attendanceQuerySchema>;

export const assignmentQuerySchema = z.object({
  status: assignmentStatusSchema.optional(),
});
export type AssignmentQuery = z.infer<typeof assignmentQuerySchema>;

export const noticeQuerySchema = z.object({
  category: noticeCategorySchema.optional(),
  limit: z.number().int().positive().max(100).optional(),
});
export type NoticeQuery = z.infer<typeof noticeQuerySchema>;

export const dateRangeQuerySchema = z.object({
  from: z.string(),
  to: z.string(),
});
export type DateRangeQuery = z.infer<typeof dateRangeQuerySchema>;

/**
 * Transport-only shape. Implementations must never persist, log or place this
 * object (especially `password`) in a client bundle or analytics event.
 */
export const erpCredentialsSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
  captcha: z.string().optional(),
});
export type ErpCredentials = z.infer<typeof erpCredentialsSchema>;

/** Opaque session reference. It deliberately carries no token or cookie. */
export const erpSessionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  expiresAt: z.string(),
  source: dataSourceSchema,
});
export type ErpSession = z.infer<typeof erpSessionSchema>;

export const dashboardDataSchema = z.object({
  profile: studentProfileSchema,
  attendance: z.array(attendanceRecordSchema),
  subjects: z.array(attendanceSummarySchema),
  assignments: z.array(assignmentSchema),
  notices: z.array(noticeSchema),
  timetable: z.array(timetableEventSchema),
  examinations: z.array(examinationEventSchema),
  sync: syncStatusSchema,
});
export type DashboardData = z.infer<typeof dashboardDataSchema>;

/* -------------------------------------------------------------------------- */
/* Milestone 2: user-owned academic data, documents and reminders              */
/* -------------------------------------------------------------------------- */

export const attendanceImportSchema = z.object({
  id: z.string(),
  userId: z.string(),
  fileName: z.string(),
  rowCount: z.number().int().nonnegative(),
  importedCount: z.number().int().nonnegative(),
  rejectedCount: z.number().int().nonnegative(),
  createdAt: z.string(),
  source: z.literal("imported"),
});
export type AttendanceImport = z.infer<typeof attendanceImportSchema>;

export const documentStateSchema = z.enum(["uploaded", "validated", "processed", "failed"]);
export type DocumentState = z.infer<typeof documentStateSchema>;

export const documentAssetSchema = z.object({
  id: z.string(),
  userId: z.string(),
  originalName: z.string(),
  originalPath: z.string(),
  originalBytes: z.number().int().nonnegative(),
  optimizedPath: z.string().nullable(),
  optimizedBytes: z.number().int().nonnegative().nullable(),
  mimeType: z.string(),
  sha256: z.string(),
  state: documentStateSchema,
  errorMessage: z.string().nullable(),
  createdAt: z.string(),
});
export type DocumentAsset = z.infer<typeof documentAssetSchema>;

export const submissionStateSchema = z.enum([
  "preparing",
  "validated",
  "compressed",
  "ready",
  "confirmed",
]);
export type SubmissionState = z.infer<typeof submissionStateSchema>;

export const submissionPreparationSchema = z.object({
  id: z.string(),
  userId: z.string(),
  assignmentId: z.string(),
  documentId: z.string(),
  state: submissionStateSchema,
  constraintsChecked: z.boolean(),
  /** Opaque receipt typed by the student after submitting in the official ERP. */
  erpConfirmation: z.string().nullable(),
  erpSubmittedAt: z.string().nullable(),
  note: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SubmissionPreparation = z.infer<typeof submissionPreparationSchema>;

export const reminderStateSchema = z.enum(["scheduled", "sent", "skipped", "cancelled"]);
export type ReminderState = z.infer<typeof reminderStateSchema>;

export const reminderSchema = z.object({
  id: z.string(),
  userId: z.string(),
  assignmentId: z.string(),
  offsetMinutes: z.number().int().positive(),
  scheduledAt: z.string(),
  state: reminderStateSchema,
  dedupeKey: z.string(),
  createdAt: z.string(),
  sentAt: z.string().nullable(),
});
export type Reminder = z.infer<typeof reminderSchema>;

export const reminderPreferenceSchema = z.object({
  userId: z.string(),
  timeZone: z.string().min(1).default("Asia/Kolkata"),
  enabled: z.boolean(),
  days7: z.boolean(),
  days3: z.boolean(),
  hours24: z.boolean(),
  hours1: z.boolean(),
  inApp: z.boolean(),
  /** Reserved for the future Web Push provider; no push is sent in milestone 2. */
  webPush: z.boolean(),
});
export type ReminderPreference = z.infer<typeof reminderPreferenceSchema>;

export const inAppNotificationSchema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string(),
  body: z.string(),
  assignmentId: z.string().nullable(),
  reminderId: z.string().nullable(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
export type InAppNotification = z.infer<typeof inAppNotificationSchema>;
