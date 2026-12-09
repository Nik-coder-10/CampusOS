import { z } from "zod";
import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    await requireCsrf(request);
    const parsed = z.object({ endpoint: z.string().url().max(1000) }).safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) return badRequest("Invalid endpoint");
    const userId = await requireUserId();
    const revoked = await getDataStore().revokePushSubscription(
      userId,
      parsed.data.endpoint,
      new Date().toISOString(),
    );
    await getDataStore().appendAudit(userId, "WEBPUSH_REVOKE", { revoked });
    return NextResponse.json({ revoked });
  } catch (error) {
    return serverError(error);
  }
}
