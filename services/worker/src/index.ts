import { getDataStore } from "@campusos/database";
import { dispatchDueReminders, scheduleRemindersForUser } from "./reminders.ts";

/**
 * Redis/BullMQ reminder worker. It is disabled unless WORKER_ENABLED=true and
 * REDIS_URL is set. Without Redis, CampusOS still evaluates due reminders
 * server-side on API requests (documented as a development fallback).
 */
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
  const queue = new Queue("campusos-reminders", { connection });

  await queue.upsertJobScheduler(
    "reminder-dispatch",
    { every: 30_000 },
    { name: "dispatch-due", data: {} },
  );

  new Worker(
    "campusos-reminders",
    async (job) => {
      if (job.name === "dispatch-due") return dispatchDueReminders(store);
      if (job.name === "sync-reminders") {
        const { userId } = job.data as { userId?: string };
        if (!userId) throw new Error("sync-reminders requires userId");
        return scheduleRemindersForUser(store, userId);
      }
      return { skipped: job.name };
    },
    { connection },
  );

  console.info("[worker] BullMQ reminder worker started.");
}

start().catch((error: unknown) => {
  console.error("[worker] failed to start", error instanceof Error ? error.message : "unknown error");
  process.exitCode = 1;
});
