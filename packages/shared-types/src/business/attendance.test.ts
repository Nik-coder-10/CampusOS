import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AttendanceRecord } from "../domain.ts";
import {
  attendanceHealth,
  attendancePercentage,
  countedAsPresent,
  isAtRisk,
  overallAttendance,
  summarizeAttendance,
} from "./attendance.ts";

function record(
  id: string,
  subjectCode: string,
  status: AttendanceRecord["status"],
): AttendanceRecord {
  return {
    id,
    subjectCode,
    subjectName: subjectCode === "CSE301" ? "Data Structures" : "Database Systems",
    date: "2026-12-01",
    status,
    source: "demo",
  };
}

describe("attendance math", () => {
  it("handles empty and rounded percentages", () => {
    assert.equal(attendancePercentage(0, 0), 0);
    assert.equal(attendancePercentage(2, 3), 66.7);
  });

  it("applies documented thresholds", () => {
    assert.equal(attendanceHealth(64), "critical");
    assert.equal(attendanceHealth(65), "warning");
    assert.equal(attendanceHealth(74.9), "warning");
    assert.equal(attendanceHealth(75), "good");
  });

  it("counts late as present and excused as absent", () => {
    assert.equal(countedAsPresent("present"), true);
    assert.equal(countedAsPresent("late"), true);
    assert.equal(countedAsPresent("excused"), false);
    assert.equal(countedAsPresent("absent"), false);
  });

  it("computes overall attendance from records", () => {
    const totals = overallAttendance([
      record("1", "CSE301", "present"),
      record("2", "CSE301", "late"),
      record("3", "CSE301", "absent"),
      record("4", "CSE301", "excused"),
    ]);
    assert.deepEqual(totals, { present: 2, total: 4, percentage: 50, health: "critical" });
  });

  it("groups by subject and sorts weakest first", () => {
    const summaries = summarizeAttendance(
      [
        record("1", "CSE301", "present"),
        record("2", "CSE301", "absent"),
        record("3", "CSE302", "present"),
        record("4", "CSE302", "present"),
      ],
      "demo",
    );
    assert.deepEqual(
      summaries.map((subject) => subject.subjectCode),
      ["CSE301", "CSE302"],
    );
    assert.equal(summaries[0]?.percentage, 50);
    assert.equal(summaries[0]?.source, "demo");
    assert.equal(summaries[0] ? isAtRisk(summaries[0]) : false, true);
    assert.equal(summaries[1] ? isAtRisk(summaries[1]) : true, false);
  });
});
