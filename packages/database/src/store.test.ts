import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { LocalJsonStore } from "./local-store.ts";

let root: string;
let store: LocalJsonStore;

before(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "campusos-store-"));
  store = new LocalJsonStore(root);
});

after(async () => {
  await rm(root, { recursive: true, force: true });
});

const assignmentInput = {
  title: "Assignment",
  subjectCode: "CSE301",
  subjectName: "Data Structures",
  description: "Demo task",
  dueAt: "2026-12-20T10:00:00.000Z",
  status: "pending" as const,
  maxFileSizeMb: 10,
  allowedMimeTypes: ["application/pdf"],
  source: "manual" as const,
};

describe("student data isolation", () => {
  it("scopes assignments, notices and documents to their owner", async () => {
    const mine = await store.createAssignment("student-a", assignmentInput);
    await store.createAssignment("student-b", { ...assignmentInput, title: "Other" });
    await store.createNotice("student-a", {
      title: "Mine",
      body: "Private",
      category: "academic",
      publishedAt: "2026-12-09T10:00:00.000Z",
      isPinned: false,
      source: "manual",
    });
    const document = await store.createDocument("student-a", {
      originalName: "a.pdf",
      originalPath: "student-a/a.pdf",
      originalBytes: 100,
      mimeType: "application/pdf",
      sha256: "abc",
      state: "uploaded",
    });

    assert.deepEqual((await store.listAssignments("student-b")).map((item) => item.title), ["Other"]);
    assert.equal((await store.listAssignments("student-a")).length, 1);
    assert.equal(await store.updateAssignment("student-b", mine.id, { title: "Hacked" }), null);
    assert.equal(await store.deleteAssignment("student-b", mine.id), false);
    assert.equal((await store.listNotices("student-b")).length, 0);
    assert.equal(await store.getDocument("student-b", document.id), null);
    assert.equal((await store.getDocument("student-a", document.id))?.originalName, "a.pdf");
  });

  it("stores attendance imports with their source and batch", async () => {
    const records = [
      {
        id: "r1",
        subjectCode: "CSE301",
        subjectName: "Data Structures",
        date: "2026-12-01",
        status: "present" as const,
        source: "imported" as const,
      },
    ];
    const result = await store.addAttendance("student-a", records, {
      fileName: "attendance.csv",
      rowCount: 1,
      rejectedCount: 0,
    });
    assert.equal(result.import?.source, "imported");
    assert.equal(result.import?.importedCount, 1);
    assert.equal((await store.listAttendance("student-b")).length, 0);
    assert.equal((await store.listAttendance("student-a"))[0]?.source, "imported");
  });
});
