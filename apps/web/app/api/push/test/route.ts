import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { sendPushToUser } from "@campusos/push";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Sends a test notification only to the authenticated user's own subscriptions. */
export async function POST(request: Request) {
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    const preferences = await getDataStore().getReminderPreference(userId);
    if (!preferences.webPush) {
      return NextResponse.json({ error: "Web Push is disabled in your preferences" }, { status: 403 });
    }
    const result = await sendPushToUser(
      userId,
      {
        title: "CampusOS test notification",
        body: "Web Push is working on this device.",
        url: "/notifications",
        tag: "campusos-test",
      },
      {},
    );
    return NextResponse.json({ result });
  } catch (error) {
    return serverError(error);
  }
}
