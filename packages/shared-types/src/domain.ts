import { z } from "zod";

/**
 * Domain vocabulary shared by every ERP connector and the web app.
 *
 * `source` is mandatory on every record. The UI uses it to make it impossible
 * to present demo data as if it came from the university ERP.
 */
export const dataSourceSchema = z.enum(["demo", "erp-live"]);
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
  title: z.string(),
  body: z.string(),
  category: noticeCategorySchema,
  publishedAt: z.string(),
  isPinned: z.boolean(),
  source: dataSourceSchema,
});
export type Notice = z.infer<typeof noticeSchema>;

export const assignmentStatusSchema = z.enum(["pending", "submitted", "graded"]);
export type AssignmentStatus = z.infer<typeof assignmentStatusSchema>;

export const assignmentSchema = z.object({
  id: z.string(),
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
});
export type Assignment = z.infer<typeof assignmentSchema>;

export const timetableEventSchema = z.object({
  id: z.string(),
  title: z.string(),
  subjectCode: z.string().nullable(),
  startsAt: z.string(),
  endsAt: z.string(),
  location: z.string(),
  kind: z.enum(["class", "lab", "exam", "event"]),
  source: dataSourceSchema,
});
export type TimetableEvent = z.infer<typeof timetableEventSchema>;

export const examinationEventSchema = z.object({
  id: z.string(),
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
  authentication: z.boolean(),
  profile: z.boolean(),
  attendance: z.boolean(),
  notices: z.boolean(),
  assignments: z.boolean(),
  submission: z.boolean(),
  timetable: z.boolean(),
  examinations: z.boolean(),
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
