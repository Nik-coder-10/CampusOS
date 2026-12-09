import type {
  Assignment,
  AssignmentQuery,
  ConnectorCapabilities,
  ConnectorMode,
  DateRangeQuery,
  AttendanceQuery,
  AttendanceRecord,
  AttendanceSummary,
  ErpCredentials,
  ErpSession,
  ExaminationEvent,
  Notice,
  NoticeQuery,
  StudentProfile,
  SyncStatus,
  TimetableEvent,
} from "@campusos/shared-types";

/** Transport-only authentication contract. Never persist or log credentials. */
export interface ErpAuthenticator {
  authenticate(credentials: ErpCredentials): Promise<ErpSession>;
  refreshSession(session: ErpSession): Promise<ErpSession>;
  endSession(session: ErpSession): Promise<void>;
}

export interface StudentProfileProvider {
  getStudentProfile(session: ErpSession | null): Promise<StudentProfile>;
}

export interface AttendanceProvider {
  getAttendance(session: ErpSession | null, query?: AttendanceQuery): Promise<AttendanceRecord[]>;
  getAttendanceSummary(session: ErpSession | null, query?: AttendanceQuery): Promise<AttendanceSummary[]>;
}

export interface NoticeProvider {
  getNotices(session: ErpSession | null, query?: NoticeQuery): Promise<Notice[]>;
}

export interface AssignmentProvider {
  getAssignments(session: ErpSession | null, query?: AssignmentQuery): Promise<Assignment[]>;
  /** Intentionally unimplemented in milestone 1. */
  submitAssignment(
    session: ErpSession,
    assignmentId: string,
    fileReference: string,
  ): Promise<SubmissionReceipt>;
}

export interface TimetableProvider {
  getTimetable(session: ErpSession | null, query: DateRangeQuery): Promise<TimetableEvent[]>;
}

export interface ExaminationProvider {
  getExaminations(session: ErpSession | null, query: DateRangeQuery): Promise<ExaminationEvent[]>;
}

export interface SyncProvider {
  getSyncStatus(session: ErpSession | null): Promise<SyncStatus>;
}

export interface SubmissionReceipt {
  id: string;
  assignmentId: string;
  submittedAt: string;
  status: "submitted";
}

/**
 * The single boundary the web app talks to. Swapping the university ERP only
 * requires a new implementation of this interface, never UI changes.
 */
export interface ErpConnector
  extends ErpAuthenticator,
    StudentProfileProvider,
    AttendanceProvider,
    NoticeProvider,
    AssignmentProvider,
    TimetableProvider,
    ExaminationProvider,
    SyncProvider {
  readonly id: string;
  readonly displayName: string;
  readonly mode: ConnectorMode;
  getCapabilities(): ConnectorCapabilities;
  /** Human-readable reasons why live features are unavailable. */
  getLimitations(): readonly string[];
}
