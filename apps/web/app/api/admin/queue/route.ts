import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { getQueueStatus } from "@campusos/worker/monitoring";
import { requireUserId } from "@/lib/auth/session";
import { serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await requireUserId();
    const user = await getDataStore().getUserById(userId);
    if (user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json(await getQueueStatus());
  } catch (error) {
    return serverError(error);
  }
}
