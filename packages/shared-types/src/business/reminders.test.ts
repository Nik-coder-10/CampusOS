import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ReminderPreference } from "../domain.ts";
import {
  buildReminderPlan,
  computeReminderSlots,
  formatInTimeZone,
  isReminderDue,
  reconcileReminders,
  reminderDedupeKey,
} from "./reminders.ts";

const DUE = "2026-12-20T10:00:00.000Z";

function preferences(overrides: Partial<ReminderPreference> = {}): ReminderPreference {
  return {
    userId: "u1",
    timeZone: "Asia/Kolkata",
    enabled: true,
    days7: true,
    days3: true,
    hours24: true,
    hours1: true,
    inApp: true,
    webPush: false,
    ...overrides,
  };
}

describe("reminder scheduling", () => {
  it("computes the four offsets and formats them in Asia/Kolkata", () => {
    const slots = computeReminderSlots(DUE);
    assert.deepEqual(
      slots.map((slot) => slot.offsetMinutes),
      [10080, 4320, 1440, 60],
    );
    assert.equal(slots[3]?.scheduledAt, "2026-12-20T09:00:00.000Z");
    assert.match(formatInTimeZone(DUE), /3:30/);
    assert.equal(isReminderDue("2026-12-20T09:00:00.000Z", new Date("2026-12-20T09:01:00Z")), true);
  });

  it("honours preferences and produces stable dedupe keys", () => {
    const plan = buildReminderPlan("u1", "a1", DUE, preferences({ hours1: false }));
    assert.deepEqual(
      plan.map((entry) => entry.offsetMinutes),
      [10080, 4320, 1440],
    );
    assert.equal(
      plan[0]?.dedupeKey,
      reminderDedupeKey("u1", "a1", DUE, 10080),
    );
    assert.notEqual(
      reminderDedupeKey("u1", "a1", DUE, 60),
      reminderDedupeKey("u1", "a1", "2026-12-21T10:00:00.000Z", 60),
    );
  });

  it("prevents duplicates and reschedules when a deadline changes", () => {
    const desired = buildReminderPlan("u1", "a1", DUE, preferences());
    const result = reconcileReminders(
      desired.slice(0, 2).map((entry) => ({
        dedupeKey: entry.dedupeKey,
        scheduledAt: entry.scheduledAt,
        state: "scheduled" as const,
      })),
      desired,
    );
    assert.equal(result.keep.length, 2);
    assert.equal(result.create.length, 2);
    assert.equal(result.cancel.length, 0);

    const changed = buildReminderPlan(
      "u1",
      "a1",
      "2026-12-21T10:00:00.000Z",
      preferences(),
    );
    const rescheduled = reconcileReminders(
      desired.map((entry) => ({
        dedupeKey: entry.dedupeKey,
        scheduledAt: entry.scheduledAt,
        state: "scheduled" as const,
      })),
      changed,
    );
    assert.equal(rescheduled.cancel.length, 4);
    assert.equal(rescheduled.create.length, 4);

    const cancelled = reconcileReminders(
      [
        {
          dedupeKey: desired[0]!.dedupeKey,
          scheduledAt: desired[0]!.scheduledAt,
          state: "cancelled" as const,
        },
      ],
      desired.slice(0, 1),
    );
    assert.equal(cancelled.reactivate.length, 1);
    assert.equal(cancelled.create.length, 0);
  });

  it("schedules nothing when reminders are disabled", () => {
    assert.deepEqual(buildReminderPlan("u1", "a1", DUE, preferences({ enabled: false })), []);
  });
});
