import type {
  Assignment,
  AssignmentStatus,
  AttendanceImport,
  AttendanceRecord,
  DataSource,
  DocumentAsset,
  DocumentState,
  ExaminationEvent,
  InAppNotification,
  Notice,
  NoticeCategory,
  Reminder,
  ReminderPlanEntry,
  ReminderPreference,
  SubmissionPreparation,
  SubmissionState,
  TimetableEvent,
} from "@campusos/shared-types";

export interface AttendanceImportInput {
  fileName: string;
  rowCount: number;
  rejectedCount: number;
}

export interface NewAssignment {
  title: string;
  subjectCode: string;
  subjectName: string;
  description: string;
  dueAt: string;
  status: AssignmentStatus;
  maxFileSizeMb: number;
  allowedMimeTypes: string[];
  source: DataSource;
}
export type AssignmentPatch = Partial<NewAssignment>;

export interface NewNotice {
  title: string;
  body: string;
  category: NoticeCategory;
  publishedAt: string;
  isPinned: boolean;
  source: DataSource;
  attachmentPath?: string | null;
  attachmentName?: string | null;
}
export type NoticePatch = Partial<
  NewNotice & { isRead: boolean; isBookmarked: boolean }
>;

export interface NewTimetableEvent {
  title: string;
  subjectCode: string | null;
  startsAt: string;
  endsAt: string;
  location: string;
  instructor: string | null;
  kind: TimetableEvent["kind"];
  source: DataSource;
}
export type TimetablePatch = Partial<NewTimetableEvent>;

export interface NewExamination {
  title: string;
  subjectCode: string | null;
  startsAt: string;
  endsAt: string;
  venue: string;
  source: DataSource;
}

export interface NewDocumentAsset {
  originalName: string;
  originalPath: string;
  originalBytes: number;
  mimeType: string;
  sha256: string;
  state: DocumentState;
  errorMessage?: string | null;
}
export type DocumentPatch = Partial<
  Pick<DocumentAsset, "optimizedPath" | "optimizedBytes" | "state" | "errorMessage">
>;

export interface NewSubmission {
  assignmentId: string;
  documentId: string;
  state: SubmissionState;
  constraintsChecked: boolean;
  note?: string | null;
}
export type SubmissionPatch = Partial<{
  state: SubmissionState;
  constraintsChecked: boolean;
  erpConfirmation: string | null;
  erpSubmittedAt: string | null;
  note: string | null;
}>;

export interface NewNotification {
  title: string;
  body: string;
  assignmentId?: string | null;
  reminderId?: string | null;
}

export type PreferencePatch = Partial<
  Pick<
    ReminderPreference,
    "timeZone" | "enabled" | "days7" | "days3" | "hours24" | "hours1" | "inApp" | "webPush"
  >
>;

/**
 * Server-side data boundary. Every method takes an explicit userId and must
 * scope its result to that user. No method accepts ERP credentials or tokens.
 */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  emailVerifiedAt: string | null;
  role: "STUDENT" | "ADMIN";
  failedLoginAttempts: number;
  lockedUntil: string | null;
  createdAt: string;
}

export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
  lastUsedAt: string;
  ipHash: string | null;
  userAgent: string | null;
}

export interface AuthTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
}

export interface PushSubscriptionRecord {
  id: string;
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface PushDeliveryRecord {
  id: string;
  userId: string;
  subscriptionId: string | null;
  reminderId: string | null;
  noticeId: string | null;
  status: string;
  error: string | null;
  attemptedAt: string;
}

export interface DataStore {
  createUser(input: { email: string; name: string; passwordHash: string }): Promise<AuthUser>;
  getUserByEmail(email: string): Promise<AuthUser | null>;
  getUserById(id: string): Promise<AuthUser | null>;
  markEmailVerified(userId: string, at: string): Promise<void>;
  setPasswordHash(userId: string, passwordHash: string): Promise<void>;
  recordFailedLogin(userId: string, at: string, lockedUntil: string | null): Promise<void>;
  clearLoginFailures(userId: string): Promise<void>;
  createSession(input: {
    userId: string;
    tokenHash: string;
    expiresAt: string;
    ipHash?: string | null;
    userAgent?: string | null;
  }): Promise<SessionRecord>;
  getSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null>;
  touchSession(id: string, at: string): Promise<void>;
  revokeSession(id: string, at: string): Promise<void>;
  revokeAllSessions(userId: string, at: string): Promise<void>;
  createEmailToken(input: { userId: string; tokenHash: string; expiresAt: string }): Promise<AuthTokenRecord>;
  consumeEmailToken(tokenHash: string, at: string): Promise<AuthTokenRecord | null>;
  createResetToken(input: { userId: string; tokenHash: string; expiresAt: string }): Promise<AuthTokenRecord>;
  consumeResetToken(tokenHash: string, at: string): Promise<AuthTokenRecord | null>;
  addPushSubscription(input: {
    userId: string;
    endpoint: string;
    p256dh: string;
    auth: string;
    userAgent?: string | null;
  }): Promise<PushSubscriptionRecord>;
  listPushSubscriptions(userId: string): Promise<PushSubscriptionRecord[]>;
  revokePushSubscription(userId: string, endpoint: string, at: string): Promise<boolean>;
  recordPushDelivery(input: {
    userId: string;
    subscriptionId?: string | null;
    reminderId?: string | null;
    noticeId?: string | null;
    status: string;
    error?: string | null;
  }): Promise<PushDeliveryRecord>;
  listPushDeliveries(userId: string): Promise<PushDeliveryRecord[]>;
  exportUserData(userId: string): Promise<Record<string, unknown>>;
  deleteUser(userId: string): Promise<boolean>;

  listAttendance(userId: string): Promise<AttendanceRecord[]>;
  addAttendance(
    userId: string,
    records: AttendanceRecord[],
    importInfo?: AttendanceImportInput,
  ): Promise<{ records: AttendanceRecord[]; import: AttendanceImport | null }>;
  deleteAttendance(userId: string, id: string): Promise<boolean>;
  listAttendanceImports(userId: string): Promise<AttendanceImport[]>;

  listAssignments(userId: string): Promise<Assignment[]>;
  createAssignment(userId: string, input: NewAssignment): Promise<Assignment>;
  updateAssignment(userId: string, id: string, patch: AssignmentPatch): Promise<Assignment | null>;
  deleteAssignment(userId: string, id: string): Promise<boolean>;

  listNotices(userId: string): Promise<Notice[]>;
  createNotice(userId: string, input: NewNotice): Promise<Notice>;
  updateNotice(userId: string, id: string, patch: NoticePatch): Promise<Notice | null>;
  deleteNotice(userId: string, id: string): Promise<boolean>;

  listTimetable(userId: string): Promise<TimetableEvent[]>;
  createTimetable(userId: string, input: NewTimetableEvent): Promise<TimetableEvent>;
  updateTimetable(userId: string, id: string, patch: TimetablePatch): Promise<TimetableEvent | null>;
  deleteTimetable(userId: string, id: string): Promise<boolean>;
  listExaminations(userId: string): Promise<ExaminationEvent[]>;
  createExamination(userId: string, input: NewExamination): Promise<ExaminationEvent>;

  createDocument(userId: string, input: NewDocumentAsset): Promise<DocumentAsset>;
  getDocument(userId: string, id: string): Promise<DocumentAsset | null>;
  listDocuments(userId: string): Promise<DocumentAsset[]>;
  updateDocument(userId: string, id: string, patch: DocumentPatch): Promise<DocumentAsset | null>;
  deleteDocument(userId: string, id: string): Promise<boolean>;

  createSubmission(userId: string, input: NewSubmission): Promise<SubmissionPreparation>;
  getSubmission(userId: string, id: string): Promise<SubmissionPreparation | null>;
  listSubmissions(userId: string): Promise<SubmissionPreparation[]>;
  updateSubmission(
    userId: string,
    id: string,
    patch: SubmissionPatch,
    assignmentStatus?: AssignmentStatus,
  ): Promise<SubmissionPreparation | null>;

  getReminderPreference(userId: string): Promise<ReminderPreference>;
  upsertReminderPreference(userId: string, patch: PreferencePatch): Promise<ReminderPreference>;
  listReminders(userId: string): Promise<Reminder[]>;
  listScheduledReminders(): Promise<Reminder[]>;
  syncReminders(userId: string, desired: ReminderPlanEntry[]): Promise<Reminder[]>;
  markReminderSent(userId: string, id: string): Promise<void>;
  cancelReminders(userId: string, dedupeKeys: string[]): Promise<void>;
  recordReminderDelivery(input: {
    userId: string;
    reminderId: string;
    channel: string;
    status: string;
    detail?: string | null;
  }): Promise<void>;

  listNotifications(userId: string): Promise<InAppNotification[]>;
  createNotification(userId: string, input: NewNotification): Promise<InAppNotification>;
  markNotificationRead(userId: string, id: string): Promise<boolean>;

  appendAudit(
    userId: string | null,
    action: string,
    metadata: Record<string, unknown>,
  ): Promise<void>;
}
