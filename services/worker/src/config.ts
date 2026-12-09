export const REMINDER_QUEUE = "campusos-reminders";
export const DEAD_LETTER_QUEUE = "campusos-reminders-dlq";

/** Counts jobs per state for health/monitoring endpoints. */
export async function getQueueMetrics(queue: {
  getJobCounts(...states: string[]): Promise<Record<string, number>>;
}): Promise<Record<string, number>> {
  return queue.getJobCounts("waiting", "active", "completed", "failed", "delayed");
}
