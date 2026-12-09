import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEAD_LETTER_QUEUE, getQueueMetrics, REMINDER_QUEUE } from "./config.ts";

describe("worker configuration", () => {
  it("names isolated reminder and dead-letter queues", () => {
    assert.notEqual(REMINDER_QUEUE, DEAD_LETTER_QUEUE);
  });

  it("reads job counts for monitoring", async () => {
    const counts = await getQueueMetrics({
      async getJobCounts(...states: string[]) {
        return Object.fromEntries(states.map((state) => [state, 0]));
      },
    });
    assert.deepEqual(Object.keys(counts).sort(), [
      "active", "completed", "delayed", "failed", "waiting",
    ]);
  });
});
