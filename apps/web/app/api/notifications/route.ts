import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({
      notifications: await getDataStore().listNotifications(await requireUserId()),
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const id = typeof body === "object" && body !== null && "id" in body ? String(body.id) : "";
  if (!id) return badRequest("Missing id");
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    return NextResponse.json({ updated: await getDataStore().markNotificationRead(userId, id) });
  } catch (error) {
    return serverError(error);
  }
}
