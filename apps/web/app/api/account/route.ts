import { z } from "zod";
import { NextResponse } from "next/server";
import { CSRF_COOKIE, SESSION_COOKIE, verifyPassword } from "@campusos/auth";
import { getDataStore } from "@campusos/database";
import { getObjectStorage } from "@campusos/document-processing";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Irreversibly deletes the authenticated user's account and stored objects. */
export async function DELETE(request: Request) {
  try {
    await requireCsrf(request);
    const parsed = z.object({ password: z.string().min(1) }).safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success) return badRequest("Current password is required");

    const store = getDataStore();
    const userId = await requireUserId();
    const user = await store.getUserById(userId);
    if (!user || !verifyPassword(user.passwordHash, parsed.data.password)) {
      return badRequest("Incorrect password");
    }

    const documents = await store.listDocuments(userId);
    const storage = getObjectStorage();
    for (const document of documents) {
      await storage.remove(userId, document.originalPath);
      if (document.optimizedPath) await storage.remove(userId, document.optimizedPath);
    }
    await store.appendAudit(null, "SETTINGS_UPDATE", { accountDeleted: true });
    const removed = await store.deleteUser(userId);

    const response = NextResponse.json({ deleted: removed });
    response.cookies.delete(SESSION_COOKIE);
    response.cookies.delete(CSRF_COOKIE);
    return response;
  } catch (error) {
    return serverError(error);
  }
}
