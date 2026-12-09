import { z } from "zod";
import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, notFound, serverError } from "@/lib/api";
import { ensureOptimized } from "@/lib/documents/processing";

export const dynamic = "force-dynamic";

/** Retries a failed optimization from the stored original. */
export async function POST(request: Request) {
  try {
    await requireCsrf(request);
    const parsed = z.object({ id: z.string() }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return badRequest("Document id is required");
    const userId = await requireUserId();
    const document = await getDataStore().getDocument(userId, parsed.data.id);
    if (!document) return notFound();
    const result = await ensureOptimized(userId, document);
    if (!result.ok) return badRequest(result.reason);
    return NextResponse.json({
      document: await getDataStore().getDocument(userId, document.id),
      result,
    });
  } catch (error) {
    return serverError(error);
  }
}
