import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Assignment } from "../domain.ts";
import {
  daysUntil,
  deadlineUrgency,
  pendingAssignments,
  upcomingDeadlines,
} from "./deadlines.ts";

const NOW = new Date("2026-12-09T00:00:00.000Z");

function assignment(
  id: string,
  dueAt: string,
  status: Assignment["status"] = "pending",
): Assignment {
  return {
    id,
    title: `Assignment ${id}`,
    subjectCode: "CSE301",
    subjectName: "Data Structures",
    description: "Demo task",
    dueAt,
    status,
    maxFileSizeMb: 10,
    allowedMimeTypes: ["application/pdf"],
    source: "demo",
  };
}

describe("deadline helpers", () => {
  it("counts whole days until a deadline", () => {
    assert.equal(daysUntil("2026-12-11T00:00:00.000Z", NOW), 2);
    assert.equal(daysUntil("2026-12-08T23:00:00.000Z", NOW), -1);
    assert.equal(Number.isNaN(daysUntil("not-a-date", NOW)), true);
  });

  it("classifies urgency", () => {
    assert.equal(deadlineUrgency("2026-12-08T12:00:00.000Z", NOW), "overdue");
    assert.equal(deadlineUrgency("2026-12-09T12:00:00.000Z", NOW), "today");
    assert.equal(deadlineUrgency("2026-12-15T00:00:00.000Z", NOW), "soon");
    assert.equal(deadlineUrgency("2026-12-25T00:00:00.000Z", NOW), "later");
  });

  it("separates pending, overdue and upcoming work", () => {
    const assignments = [
      assignment("a", "2026-12-20T00:00:00.000Z"),
      assignment("b", "2026-12-11T00:00:00.000Z"),
      assignment("c", "2026-12-01T00:00:00.000Z"),
      assignment("d", "2026-12-10T00:00:00.000Z", "submitted"),
    ];
    assert.deepEqual(
      pendingAssignments(assignments).map((item) => item.id),
      ["c", "b", "a"],
    );
    assert.deepEqual(
      upcomingDeadlines(assignments, NOW).map((item) => item.id),
      ["b", "a"],
    );
    assert.deepEqual(
      upcomingDeadlines(assignments, NOW, 1).map((item) => item.id),
      ["b"],
    );
  });
});
