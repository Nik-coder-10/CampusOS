import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AttendanceRecord } from "../domain.ts";
import {
  ATTENDANCE_TARGETS,
  attendanceProjections,
  classesNeededForTarget,
  projectedAttendance,
} from "./attendance-projections.ts";

describe("attendance projections", () => {
  it("computes consecutive classes needed for each target", () => {
    assert.equal(classesNeededForTarget(70, 100, 75), 20);
    assert.equal(classesNeededForTarget(75, 100, 80), 25);
    assert.equal(classesNeededForTarget(80, 100, 75), 0);
    assert.equal(classesNeededForTarget(70, 100, 100), null);
    assert.equal(classesNeededForTarget(50, 100, 75, 10), null);
  });

  it("projects the percentage after future attendance", () => {
    assert.equal(projectedAttendance(70, 100, 20), 75);
    assert.equal(projectedAttendance(60, 100, 0, 10), 54.5);
  });

  it("flags shortages by subject", () => {
    const records: AttendanceRecord[] = [];
    for (let index = 0; index < 10; index += 1) {
      records.push({
        id: `r${index}`,
        subjectCode: "CSE301",
        subjectName: "Data Structures",
        date: `2026-12-${String(index + 1).padStart(2, "0")}`,
        status: index < 6 ? "present" : "absent",
        source: "imported",
      });
    }
    const [projection] = attendanceProjections(records);
    assert.deepEqual(ATTENDANCE_TARGETS, [75, 80, 85]);
    assert.equal(projection?.subject.percentage, 60);
    assert.equal(projection?.targets[75], 6);
    assert.equal(projection?.targets[80], 10);
    assert.equal(projection?.shortage, true);
  });
});
