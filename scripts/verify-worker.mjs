import { Queue } from "bullmq";
import Redis from "ioredis";

const url = process.env.REDIS_URL ?? "redis://127.0.0.1:6380";
const connection = new Redis(url, { maxRetriesPerRequest: null });
const queue = new Queue("campusos-reminders", { connection });
const dlq = new Queue("campusos-reminders-dlq", { connection });
const mode = process.argv[2] ?? "status";

if (mode === "add") {
  const id = `verify-${Date.now()}`;
  await queue.add("sync-reminders", { userId: "verify-user" }, {
    jobId: id,
    delay: 60_000,
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
  });
  await queue.add("sync-reminders", { invalid: true }, {
    jobId: `invalid-${Date.now()}`,
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
  });
  console.log("added delayed and invalid jobs");
} else {
  console.log(
    JSON.stringify({
      delayed: (await queue.getDelayed()).length,
      failed: (await queue.getFailed()).length,
      waiting: (await queue.getWaiting()).length,
      deadLetterFailed: (await dlq.getFailed()).length,
      deadLetterWaiting: (await dlq.getWaiting()).length,
    }),
  );
}
await queue.close();
await dlq.close();
await connection.quit();
