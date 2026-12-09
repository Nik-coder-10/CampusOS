import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { LocalJsonStore } from "@campusos/database";
import { dispatchDueReminders, scheduleRemindersForUser } from "./reminders.ts";

const DAY = 86_400_000;
let root: string;

before(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "campusos-reminders-"));
});

after(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("reminder worker", () => {
  it("schedules once, dedupes and reschedules changed deadlines", async () => {
    const store = new LocalJsonStore(root);
    const userId = "student-a";
    const now = Date.now();
    const originalDue = new Date(now + 8 * DAY).toISOString();

    const assignment = await store.createAssignment(userId, {
      title: "Report",
      subjectCode: "CSE301",
      subjectName: "Data Structures",
      description: "Demo task",
      dueAt: originalDue,
      status: "pending",
      maxFileSizeMb: 10,
      allowedMimeTypes: ["application/pdf"],
      source: "manual",
    });

    const first = await scheduleRemindersForUser(store, userId);
    assert.equal(first.length, 4);
    const second = await scheduleRemindersForUser(store, userId);
    assert.equal(second.length, 4);
    assert.equal(new Set(second.map((item) => item.dedupeKey)).size, 4);

    const tooEarly = await dispatchDueReminders(store, new Date(now));
    assert.equal(tooEarly.length, 0);

    const dispatched = await dispatchDueReminders(store, new Date(now + DAY + 60_000));
    assert.equal(dispatched.length, 1);
    assert.ok(dispatched[0]?.notificationId);
    const secondDispatch = await dispatchDueReminders(store, new Date(now + DAY + 60_000));
    assert.equal(secondDispatch.length, 0);
    const notifications = await store.listNotifications(userId);
    assert.equal(notifications.length, 1);

    const changedDue = new Date(now + 9 * DAY).toISOString();
    await store.updateAssignment(userId, assignment.id, { dueAt: changedDue });
    const rescheduled = await scheduleRemindersForUser(store, userId);
    const scheduled = rescheduled.filter((item) => item.state === "scheduled");
    assert.equal(scheduled.length, 4);
    assert.equal(scheduled.every((item) => item.dedupeKey.includes(changedDue)), true);
    assert.equal(rescheduled.filter((item) => item.state === "cancelled").length, 3);
  });
});
