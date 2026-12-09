import {
  filterAssignments,
  summarizeAttendance,
  type Assignment,
  type AssignmentQuery,
  type AttendanceQuery,
  type AttendanceRecord,
  type AttendanceSummary,
  type ConnectorCapabilities,
  type DateRangeQuery,
  type ErpCredentials,
  type ErpSession,
  type ExaminationEvent,
  type Notice,
  type NoticeQuery,
  type StudentProfile,
  type SyncStatus,
  type TimetableEvent,
} from "@campusos/shared-types";
import { NotImplementedError } from "../errors.ts";
import type {
  ErpConnector,
  SubmissionReceipt,
} from "../interfaces.ts";
import { buildDemoData } from "./demo-data.ts";

export const JECRC_DEMO_LIMITATIONS = [
  "No official public API for JECRC student records has been published or authorized.",
  "The public portal uses ASP.NET WebForms with ViewState, event validation and client-side RSA credential encryption.",
  "A four-character image CAPTCHA and optional email/mobile OTP protect login; these must not be bypassed or automated.",
  "Demo credentials are never requested, stored or forwarded. Authentication throws NotImplementedError.",
  "Assignment submission is disabled; no file is uploaded and no ERP form is posted.",
  "All data returned by this adapter is fictional and marked source: 'demo'.",
] as const;

/**
 * Adapter for JECRC University's Mastersoft ERP.
 *
 * Milestone 1 implements read-shaped methods with clearly labelled fictional
 * data only. Authentication and submission exist as interface contracts and
 * throw loudly rather than imitating a working integration.
 */
export class JecrcMastersoftDemoConnector implements ErpConnector {
  readonly id = "jecrc-mastersoft-demo";
  readonly displayName = "JECRC University (Mastersoft) — demo adapter";
  readonly mode = "demo" as const;

  getCapabilities(): ConnectorCapabilities {
    return {
      authentication: false,
      profile: true,
      attendance: true,
      notices: true,
      assignments: true,
      submission: false,
      timetable: true,
      examinations: true,
      supportsAuthentication: false,
      supportsAttendanceSync: false,
      supportsNoticeSync: false,
      supportsAssignmentSync: false,
      supportsAssignmentSubmission: false,
      supportsTimetableSync: false,
      supportsExamSync: false,
    };
  }

  getLimitations(): readonly string[] {
    return JECRC_DEMO_LIMITATIONS;
  }

  async authenticate(_credentials: ErpCredentials): Promise<ErpSession> {
    throw new NotImplementedError("ERP authentication");
  }

  async refreshSession(_session: ErpSession): Promise<ErpSession> {
    throw new NotImplementedError("ERP session refresh");
  }

  async endSession(_session: ErpSession): Promise<void> {
    throw new NotImplementedError("ERP session termination");
  }

  async getStudentProfile(_session: ErpSession | null): Promise<StudentProfile> {
    return buildDemoData().profile;
  }

  async getAttendance(
    _session: ErpSession | null,
    query: AttendanceQuery = {},
  ): Promise<AttendanceRecord[]> {
    return buildDemoData().attendance.filter((record) => {
      if (query.subjectCode && record.subjectCode !== query.subjectCode) return false;
      if (query.from && record.date < query.from) return false;
      if (query.to && record.date > query.to) return false;
      return true;
    });
  }

  async getAttendanceSummary(
    session: ErpSession | null,
    query: AttendanceQuery = {},
  ): Promise<AttendanceSummary[]> {
    return summarizeAttendance(await this.getAttendance(session, query), "demo");
  }

  async getNotices(
    _session: ErpSession | null,
    query: NoticeQuery = {},
  ): Promise<Notice[]> {
    const notices = buildDemoData().notices.filter(
      (notice) => !query.category || notice.category === query.category,
    );
    return query.limit ? notices.slice(0, query.limit) : notices;
  }

  async getAssignments(
    _session: ErpSession | null,
    query: AssignmentQuery = {},
  ): Promise<Assignment[]> {
    return filterAssignments(buildDemoData().assignments, query.status);
  }

  async submitAssignment(
    _session: ErpSession,
    _assignmentId: string,
    _fileReference: string,
  ): Promise<SubmissionReceipt> {
    throw new NotImplementedError("ERP assignment submission");
  }

  async getTimetable(
    _session: ErpSession | null,
    query: DateRangeQuery,
  ): Promise<TimetableEvent[]> {
    return buildDemoData().timetable.filter(
      (event) => event.startsAt >= query.from && event.startsAt <= query.to,
    );
  }

  async getExaminations(
    _session: ErpSession | null,
    query: DateRangeQuery,
  ): Promise<ExaminationEvent[]> {
    return buildDemoData().examinations.filter(
      (exam) => exam.startsAt >= query.from && exam.startsAt <= query.to,
    );
  }

  async getSyncStatus(_session: ErpSession | null): Promise<SyncStatus> {
    return buildDemoData().sync;
  }
}
