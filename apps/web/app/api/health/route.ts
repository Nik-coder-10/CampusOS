import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { validateConfig } from "@campusos/config";
import { getDataStore } from "@campusos/database";
import { createLogger } from "@campusos/observability";

export const dynamic = "force-dynamic";

const logger = createLogger("web-health");

async function databaseCheck(): Promise<"ok" | "error"> {
  try {
    await getDataStore().listAttendance("__health_probe__");
    return "ok";
  } catch {
    return "error";
  }
}

async function redisCheck(): Promise<"ok" | "error" | "not-configured"> {
  if (!process.env.REDIS_URL) return "not-configured";
  try {
    const { default: Redis } = await import("ioredis");
    const client = new Redis(process.env.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
    });
    await client.connect();
    await client.ping();
    await client.quit();
    return "ok";
  } catch {
    return "error";
  }
}

export async function GET() {
  const headerJar = await headers();
  const requestId = headerJar.get("x-request-id") ?? undefined;
  const config = validateConfig();
  const started = Date.now();
  const [database, redis] = await Promise.all([databaseCheck(), redisCheck()]);
  const latencyMs = Date.now() - started;
  const status = database === "error" || redis === "error" ? "degraded" : "ok";

  logger.info("health_check", {
    requestId,
    status,
    database,
    redis,
    latencyMs,
    environment: config.environment,
  });

  return NextResponse.json(
    {
      status,
      service: "campusos-web",
      requestId,
      environment: config.environment,
      connectorMode: config.safe.connectorMode,
      dataMode: "demo-only-erp",
      timestamp: new Date().toISOString(),
      latencyMs,
      checks: {
        database,
        redis,
        storage: config.safe.supabaseConfigured ? "configured" : "development",
        email: config.safe.emailConfigured ? "configured" : "development",
        push: config.safe.pushConfigured ? "configured" : "not-configured",
        csrf: config.safe.csrfConfigured ? "configured" : "development",
      },
    },
    { status: status === "ok" ? 200 : 503 },
  );
}
