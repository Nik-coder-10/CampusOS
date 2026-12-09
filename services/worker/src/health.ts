import http from "node:http";

export interface WorkerHealth {
  service: "campusos-worker";
  startedAt: string;
  ready: boolean;
  shuttingDown: boolean;
  lastJobAt: string | null;
  processed: number;
  failed: number;
  redisVersion: string | null;
}

export const workerHealth: WorkerHealth = {
  service: "campusos-worker",
  startedAt: new Date().toISOString(),
  ready: false,
  shuttingDown: false,
  lastJobAt: null,
  processed: 0,
  failed: 0,
  redisVersion: null,
};

function parseVersion(info: string): string | null {
  const match = /redis_version:([^\r\n]+)/.exec(info);
  return match?.[1] ?? null;
}

export function isSupportedRedisVersion(version: string | null): boolean {
  if (!version) return false;
  const [major, minor] = version.split(".").map(Number);
  return (major ?? 0) > 6 || (major === 6 && (minor ?? 0) >= 2);
}

export async function checkRedisVersion(
  connection: { info(section: string): Promise<string> },
): Promise<string> {
  const version = parseVersion(await connection.info("server"));
  workerHealth.redisVersion = version;
  if (!isSupportedRedisVersion(version)) {
    const message = `Redis 6.2+ required; found ${version ?? "unknown"}`;
    if (process.env.NODE_ENV === "production" || process.env.APP_ENV === "staging") {
      throw new Error(message);
    }
    console.warn(`[worker] ${message} (development fallback)`);
  }
  return version ?? "unknown";
}

/** Lightweight HTTP health endpoint for process supervisors and monitoring. */
export function startHealthServer(port: number): http.Server {
  const server = http.createServer((request, response) => {
    if (request.url !== "/health") {
      response.writeHead(404).end();
      return;
    }
    const healthy = workerHealth.ready && !workerHealth.shuttingDown;
    response.writeHead(healthy ? 200 : 503, { "content-type": "application/json" });
    response.end(JSON.stringify({ ...workerHealth, timestamp: new Date().toISOString() }));
  });
  server.listen(port, () => console.info(`[worker] health endpoint on :${port}/health`));
  return server;
}
