import type { Redis } from "ioredis";
import { assertWorkerConfig } from "@campusos/config";
import { getDataStore } from "@campusos/database";
import { createLogger } from "@campusos/observability";
import { DEAD_LETTER_QUEUE, REMINDER_QUEUE } from "./config.ts";
import { checkRedisVersion, startHealthServer, workerHealth } from "./health.ts";
import { dispatchDueReminders, scheduleRemindersForUser } from "./reminders.ts";

const logger = createLogger("worker");

/** Stable job ids prevent duplicate sync jobs for the same student. */
export function enqueueReminderSync(
  queue: { add(name: string, data: unknown, opts: unknown): Promise<unknown> },
  userId: string,
) {
  return queue.add(
    "sync-reminders",
    { userId },
    {
      jobId: `sync-${userId}`,
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
    },
  );
}

async function start(): Promise<void> {
  if (process.env.WORKER_ENABLED !== "true" || !process.env.REDIS_URL) {
    logger.info("worker_disabled", { reason: "WORKER_ENABLED or REDIS_URL missing" });
    return;
  }
  assertWorkerConfig();

  const [{ Queue, Worker }, { default: RedisClient }] = await Promise.all([
    import("bullmq"),
    import("ioredis"),
  ]);
  const connection: Redis = new RedisClient(process.env.REDIS_URL!, {
    maxRetriesPerRequest: null,
  });
  await checkRedisVersion(connection as unknown as { info(section: string): Promise<string> });

  const store = getDataStore();
  const queue = new Queue(REMINDER_QUEUE, { connection });
  const deadLetter = new Queue(DEAD_LETTER_QUEUE, { connection });
  const healthPort = Number(process.env.WORKER_HEALTH_PORT ?? 8081);
  const healthServer = startHealthServer(healthPort);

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
      if (job.name === "dispatch-due") {
        const result = await dispatchDueReminders(store);
        logger.info("job_completed", { jobId: job.id, name: job.name, count: result.length });
        return result;
      }
      if (job.name === "sync-reminders") {
        const { userId } = job.data as { userId?: string };
        if (!userId) throw new Error("sync-reminders requires userId");
        const result = await scheduleRemindersForUser(store, userId);
        logger.info("job_completed", { jobId: job.id, name: job.name, count: result.length });
        return result;
      }
      return { skipped: job.name };
    },
    { connection, concurrency: Number(process.env.WORKER_CONCURRENCY ?? 5) },
  );

  worker.on("completed", () => {
    workerHealth.processed += 1;
    workerHealth.lastJobAt = new Date().toISOString();
  });
  worker.on("failed", async (job, error) => {
    workerHealth.failed += 1;
    workerHealth.lastJobAt = new Date().toISOString();
    logger.error("job_failed", {
      jobId: job?.id,
      name: job?.name,
      attemptsMade: job?.attemptsMade,
      message: error.message,
    });
    if (!job || job.attemptsMade < 3) return;
    await deadLetter.add(
      "failed-job",
      { name: job.name, data: job.data, error: error.message },
      { jobId: `dlq-${job.id}`, attempts: 1, removeOnComplete: false },
    );
  });

  workerHealth.ready = true;
  logger.info("worker_started", { queue: REMINDER_QUEUE, healthPort });

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    workerHealth.ready = false;
    workerHealth.shuttingDown = true;
    logger.info("worker_shutdown", { signal });
    healthServer.close();
    await worker.close();
    await queue.close();
    await deadLetter.close();
    await connection.quit();
    process.exit(0);
  };
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

start().catch((error: unknown) => {
  logger.error("worker_start_failed", { message: error instanceof Error ? error.message : "unknown" });
  process.exitCode = 1;
});
