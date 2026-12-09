import { getDataStore } from "@campusos/database";
import { DEAD_LETTER_QUEUE, REMINDER_QUEUE } from "./config.ts";
import { dispatchDueReminders, scheduleRemindersForUser } from "./reminders.ts";

async function start(): Promise<void> {
  if (process.env.WORKER_ENABLED !== "true" || !process.env.REDIS_URL) {
    console.info("[worker] disabled: set WORKER_ENABLED=true and REDIS_URL to enable BullMQ jobs.");
    return;
  }

  const [{ Queue, Worker }, { default: Redis }] = await Promise.all([
    import("bullmq"),
    import("ioredis"),
  ]);
  const connection = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: null });
  const store = getDataStore();
  const queue = new Queue(REMINDER_QUEUE, { connection });
  const deadLetter = new Queue(DEAD_LETTER_QUEUE, { connection });

  await queue.upsertJobScheduler(
    "reminder-dispatch",
    { every: 30_000 },
    {
      name: "dispatch-due",
      data: {},
      opts: { attempts: 3, backoff: { type: "exponential", delay: 5000 } },
    },
  );

  const worker = new Worker(
    REMINDER_QUEUE,
    async (job) => {
      if (job.name === "dispatch-due") return dispatchDueReminders(store);
      if (job.name === "sync-reminders") {
        const { userId } = job.data as { userId?: string };
        if (!userId) throw new Error("sync-reminders requires userId");
        return scheduleRemindersForUser(store, userId);
      }
      return { skipped: job.name };
    },
    { connection, concurrency: 5 },
  );

  worker.on("failed", async (job, error) => {
    if (!job || job.attemptsMade < 3) return;
    // Duplicate prevention: a stable id avoids re-queuing the same failure.
    await deadLetter.add(
      "failed-job",
      { name: job.name, data: job.data, error: error.message },
      { jobId: `dlq-${job.id}`, attempts: 1, removeOnComplete: false },
    );
  });

  console.info("[worker] BullMQ reminder worker started.");
}

start().catch((error: unknown) => {
  console.error("[worker] failed to start", error instanceof Error ? error.message : "unknown error");
  process.exitCode = 1;
});
