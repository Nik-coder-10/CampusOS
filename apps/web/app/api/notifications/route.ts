import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { getWriteUserId } from "@/lib/auth/session";
import { badRequest, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({
      notifications: await getDataStore().listNotifications(await getWriteUserId()),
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
    const userId = await getWriteUserId();
    return NextResponse.json({ updated: await getDataStore().markNotificationRead(userId, id) });
  } catch (error) {
    return serverError(error);
  }
}
