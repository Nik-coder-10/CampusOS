/**
 * Background worker scaffold for Redis + BullMQ jobs.
 *
 * No jobs are registered in milestone 1. Do not add simulated ERP sync or
 * submission jobs — see docs/roadmap.md for the authorization preconditions.
 */
export interface JobHandler {
  name: string;
  run(): Promise<void>;
}

export const registeredJobs: readonly JobHandler[] = [];

export function startWorker(): void {
  if (process.env.WORKER_ENABLED !== "true") {
    console.info("[worker] disabled (WORKER_ENABLED is not 'true').");
    return;
  }
  console.info(`[worker] started with ${registeredJobs.length} registered jobs (none expected yet).`);
}

startWorker();
