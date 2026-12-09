import { z } from "zod";
import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

const schema = z.object({
  subscription: z.object({
    endpoint: z.string().url().max(1000),
    keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
  }),
});

export async function POST(request: Request) {
  try {
    await requireCsrf(request);
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return badRequest("Invalid push subscription");
    const userId = await requireUserId();
    const subscription = await getDataStore().addPushSubscription({
      userId,
      endpoint: parsed.data.subscription.endpoint,
      p256dh: parsed.data.subscription.keys.p256dh,
      auth: parsed.data.subscription.keys.auth,
      userAgent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
    });
    await getDataStore().appendAudit(userId, "WEBPUSH_SUBSCRIBE", {
      endpointHash: subscription.id,
    });
    return NextResponse.json({ subscribed: true }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
