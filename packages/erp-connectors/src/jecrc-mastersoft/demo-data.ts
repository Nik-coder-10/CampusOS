import type {
  Assignment,
  AttendanceRecord,
  ExaminationEvent,
  Notice,
  StudentProfile,
  SyncStatus,
  TimetableEvent,
} from "@campusos/shared-types";

/**
 * Every value in this file is fictional. `source: "demo"` is attached to every
 * record so the UI can label it. Nothing here is derived from the live ERP.
 */

const SUBJECTS = [
  { code: "CSE301", name: "Data Structures & Algorithms" },
  { code: "CSE302", name: "Database Management Systems" },
  { code: "CSE303", name: "Operating Systems" },
  { code: "MATH201", name: "Discrete Mathematics" },
] as const;

function dayOffset(base: Date, days: number): Date {
  const result = new Date(base);
  result.setHours(12, 0, 0, 0);
  result.setDate(result.getDate() + days);
  return result;
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function atTime(base: Date, days: number, hour: number, minute = 0): string {
  const result = dayOffset(base, days);
  result.setHours(hour, minute, 0, 0);
  return result.toISOString();
}

function buildAttendance(now: Date): AttendanceRecord[] {
  const records: AttendanceRecord[] = [];
  for (let offset = -28; offset < 0; offset += 1) {
    const day = dayOffset(now, offset);
    if (day.getDay() === 0) continue;

    for (let subjectIndex = 0; subjectIndex < SUBJECTS.length; subjectIndex += 1) {
      const subject = SUBJECTS[subjectIndex]!;
      const status =
        subjectIndex === 2 && offset % 3 === 0
          ? "absent"
          : offset % 13 === 0
            ? "late"
            : "present";
      records.push({
        id: `demo-att-${Math.abs(offset)}-${subject.code}`,
        subjectCode: subject.code,
        subjectName: subject.name,
        date: isoDay(day),
        status,
        source: "demo",
      });
    }
  }
  return records;
}

function buildAssignments(now: Date): Assignment[] {
  const drafts: Array<{
    id: string;
    title: string;
    subjectIndex: number;
    dueInDays: number;
    status: Assignment["status"];
    description: string;
  }> = [
    {
      id: "demo-asg-01",
      title: "Binary Search Tree operations report",
      subjectIndex: 0,
      dueInDays: 1,
      status: "pending",
      description: "Implement insert/delete/search and document time complexity.",
    },
    {
      id: "demo-asg-02",
      title: "Normalization case study",
      subjectIndex: 1,
      dueInDays: 3,
      status: "pending",
      description: "Normalize the given schema up to 3NF and justify each step.",
    },
    {
      id: "demo-asg-03",
      title: "Process scheduling simulator",
      subjectIndex: 2,
      dueInDays: 5,
      status: "pending",
      description: "Compare FCFS, SJF and round-robin on a fixed workload.",
    },
    {
      id: "demo-asg-04",
      title: "Graph theory problem set",
      subjectIndex: 3,
      dueInDays: 8,
      status: "pending",
      description: "Solve exercises 4.1–4.12 with proof sketches.",
    },
    {
      id: "demo-asg-05",
      title: "SQL join worksheet",
      subjectIndex: 1,
      dueInDays: 12,
      status: "pending",
      description: "Write queries for the supplied sample database.",
    },
    {
      id: "demo-asg-06",
      title: "Hashing techniques handout",
      subjectIndex: 0,
      dueInDays: -2,
      status: "submitted",
      description: "Demo record of an already submitted assignment.",
    },
    {
      id: "demo-asg-07",
      title: "Deadlock detection exercise",
      subjectIndex: 2,
      dueInDays: -6,
      status: "graded",
      description: "Demo record of a graded assignment.",
    },
  ];

  return drafts.map((draft) => {
    const subject = SUBJECTS[draft.subjectIndex]!;
    return {
      id: draft.id,
      title: draft.title,
      subjectCode: subject.code,
      subjectName: subject.name,
      description: draft.description,
      dueAt: atTime(now, draft.dueInDays, 23, 59),
      status: draft.status,
      maxFileSizeMb: 10,
      allowedMimeTypes: ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
      source: "demo",
    };
  });
}

function buildNotices(now: Date): Notice[] {
  const drafts: Array<{
    id: string;
    title: string;
    body: string;
    category: Notice["category"];
    daysAgo: number;
    isPinned: boolean;
  }> = [
    {
      id: "demo-not-01",
      title: "End-semester examination timetable released",
      body: "The provisional examination schedule has been published. Students should verify their paper codes and reporting times with the ERP notice board.",
      category: "exam",
      daysAgo: 0,
      isPinned: true,
    },
    {
      id: "demo-not-02",
      title: "Library extended hours during deadline week",
      body: "The central library will remain open until 22:00 on weekdays for the remainder of the semester.",
      category: "administrative",
      daysAgo: 1,
      isPinned: false,
    },
    {
      id: "demo-not-03",
      title: "Guest lecture: Distributed Systems",
      body: "A guest lecture on distributed consensus will be held in the main auditorium. Attendance is optional but recommended.",
      category: "academic",
      daysAgo: 3,
      isPinned: false,
    },
    {
      id: "demo-not-04",
      title: "Placement drive registration open",
      body: "Final-year students may register through the placement cell portal. Eligibility criteria are listed in the attached circular.",
      category: "placement",
      daysAgo: 5,
      isPinned: false,
    },
  ];

  return drafts.map((draft) => ({
    id: draft.id,
    title: draft.title,
    body: draft.body,
    category: draft.category,
    publishedAt: atTime(now, -draft.daysAgo, 10, 30),
    isPinned: draft.isPinned,
    isRead: false,
    isBookmarked: false,
    attachmentPath: null,
    attachmentName: null,
    source: "demo",
  }));
}

function buildTimetable(now: Date): TimetableEvent[] {
  const events: TimetableEvent[] = [];
  for (let offset = 0; offset <= 7; offset += 1) {
    const day = dayOffset(now, offset);
    if (day.getDay() === 0) continue;

    const morning = SUBJECTS[offset % SUBJECTS.length]!;
    const afternoon = SUBJECTS[(offset + 2) % SUBJECTS.length]!;
    events.push({
      id: `demo-tt-${offset}-am`,
      title: morning.name,
      subjectCode: morning.code,
      startsAt: atTime(now, offset, 9, 30),
      endsAt: atTime(now, offset, 10, 30),
      location: offset % 2 === 0 ? "Block A / 204" : "Block B / 301",
      kind: offset % 3 === 0 ? "lab" : "class",
      source: "demo",
    });
    events.push({
      id: `demo-tt-${offset}-pm`,
      title: afternoon.name,
      subjectCode: afternoon.code,
      startsAt: atTime(now, offset, 14, 0),
      endsAt: atTime(now, offset, 15, 0),
      location: "Block A / 202",
      kind: "class",
      source: "demo",
    });
  }
  return events;
}

function buildExaminations(now: Date): ExaminationEvent[] {
  return [
    { code: "CSE301", title: "Data Structures & Algorithms", days: 12 },
    { code: "CSE302", title: "Database Management Systems", days: 19 },
    { code: "MATH201", title: "Discrete Mathematics", days: 26 },
  ].map((exam) => ({
    id: `demo-exam-${exam.code}`,
    title: `${exam.title} — End Semester`,
    subjectCode: exam.code,
    startsAt: atTime(now, exam.days, 10, 0),
    endsAt: atTime(now, exam.days, 13, 0),
    venue: "Examination Hall 2",
    source: "demo",
  }));
}

const PROFILE: StudentProfile = {
  id: "demo-student-001",
  fullName: "Aarav Sharma",
  program: "B.Tech Computer Science & Engineering",
  semester: 6,
  enrollmentNumber: "2023JECSE0142",
  email: "aarav.sharma@student.jecrc.demo",
  source: "demo",
};

const SYNC: SyncStatus = {
  state: "demo",
  message: "Demo mode — no ERP synchronization is configured or attempted.",
  lastSyncedAt: null,
  nextSyncedAt: null,
  source: "demo",
};

export interface DemoData {
  profile: StudentProfile;
  attendance: AttendanceRecord[];
  assignments: Assignment[];
  notices: Notice[];
  timetable: TimetableEvent[];
  examinations: ExaminationEvent[];
  sync: SyncStatus;
}

/** Builds a fresh, internally consistent fictional snapshot. */
export function buildDemoData(now: Date = new Date()): DemoData {
  return {
    profile: PROFILE,
    attendance: buildAttendance(now),
    assignments: buildAssignments(now),
    notices: buildNotices(now),
    timetable: buildTimetable(now),
    examinations: buildExaminations(now),
    sync: SYNC,
  };
}
