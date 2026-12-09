import { getQueueMetrics, REMINDER_QUEUE, DEAD_LETTER_QUEUE } from "./config.ts";

export async function getQueueStatus(): Promise<{
  enabled: boolean;
  queues?: Record<string, Record<string, number>>;
}> {
  if (!process.env.REDIS_URL) return { enabled: false };
  const [{ Queue }, { default: Redis }] = await Promise.all([
    import("bullmq"),
    import("ioredis"),
  ]);
  const connection = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    lazyConnect: true,
  });
  await connection.connect();
  const reminders = new Queue(REMINDER_QUEUE, { connection });
  const deadLetter = new Queue(DEAD_LETTER_QUEUE, { connection });
  const result = {
    enabled: true,
    queues: {
      reminders: await getQueueMetrics(reminders),
      deadLetter: await getQueueMetrics(deadLetter),
    },
  };
  await connection.quit();
  return result;
}
