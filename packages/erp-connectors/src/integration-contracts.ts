import type {
  Assignment,
  AttendanceRecord,
  ErpSession,
  ExaminationEvent,
  Notice,
  SyncStatus,
  TimetableEvent,
} from "@campusos/shared-types";

/**
 * Contract for a future, officially authorized Mastersoft API integration.
 * Implementations must be configured with a documented endpoint and an
 * institution-approved credential; none exists at milestone 2.
 */
export interface OfficialApiIntegration {
  readonly provider: string;
  readonly requiresAuthorization: true;
  isAuthorized(): boolean;
  getDocumentedEndpoints(): readonly string[];
  getAttendance(session: ErpSession, from: string, to: string): Promise<AttendanceRecord[]>;
  getNotices(session: ErpSession): Promise<Notice[]>;
  getAssignments(session: ErpSession): Promise<Assignment[]>;
  getTimetable(session: ErpSession): Promise<TimetableEvent[]>;
  getExaminations(session: ErpSession): Promise<ExaminationEvent[]>;
}

/**
 * Contract for imports the student performs themselves (CSV/manual entry).
 * Every imported record must be stamped `source: "imported"` or `"manual"`.
 */
export interface AuthorizedManualImport {
  importAttendance(input: { fileName: string; content: string }): Promise<AttendanceRecord[]>;
  importAssignments(input: Assignment[]): Promise<Assignment[]>;
}

/** Future background synchronization, never browser automation. */
export interface ErpSynchronizationService {
  sync(scope: {
    userId: string;
    from: string;
    to: string;
  }): Promise<SyncStatus>;
  cancel(scope: { userId: string }): Promise<void>;
}

export interface IntegrationReadiness {
  provider: string;
  authorized: boolean;
  requirements: readonly string[];
}

export const JECRC_INTEGRATION_READINESS: IntegrationReadiness = {
  provider: "jecrc-mastersoft",
  authorized: false,
  requirements: [
    "Written authorization from JECRC University and Mastersoft naming permitted data and operations",
    "Documented API or sanctioned integration endpoint with a test sandbox",
    "Institution-approved student consent and identity flow (never ERP password capture)",
    "Secrets in a managed store, encrypted connection metadata, least-privilege scope",
    "Published upload constraints and review process before submission is enabled",
    "Audit logging, distributed rate limiting, retention policy and privacy review",
  ],
};
