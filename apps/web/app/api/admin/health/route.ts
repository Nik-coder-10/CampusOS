import { NextResponse } from "next/server";
import { validateConfig } from "@campusos/config";
import { getDataStore } from "@campusos/database";
import { getQueueStatus } from "@campusos/worker/monitoring";
import { createLogger } from "@campusos/observability";
import { requireUserId } from "@/lib/auth/session";
import { serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

const logger = createLogger("admin-health");

export async function GET() {
  try {
    const userId = await requireUserId();
    const user = await getDataStore().getUserById(userId);
    if (user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const config = validateConfig();
    let queue: unknown = { enabled: false };
    try {
      queue = await getQueueStatus();
    } catch {
      queue = { enabled: false, error: "Redis unavailable" };
    }
    logger.info("admin_health_view", { userId, environment: config.environment });
    return NextResponse.json({
      environment: config.environment,
      ok: config.ok,
      missing: config.missing,
      invalid: config.invalid,
      warnings: config.warnings,
      configuration: config.safe,
      queue,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return serverError(error);
  }
}
