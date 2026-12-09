/// <reference path="./web-push.d.ts" />
import { sendNotification, setVapidDetails } from "web-push";
import { getDataStore } from "@campusos/database";

let configured = false;

function configure(): void {
  if (configured) return;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    throw new Error("VAPID keys are not configured");
  }
  setVapidDetails(
    process.env.VAPID_SUBJECT ?? "mailto:admin@campusos.app",
    publicKey,
    privateKey,
  );
  configured = true;
}

export function getVapidPublicKey(): string {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!key) throw new Error("VAPID public key is not configured");
  return key;
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  /** Notification tag lets the browser collapse duplicate alerts. */
  tag?: string;
}

export interface PushContext {
  reminderId?: string | null;
  noticeId?: string | null;
}

export interface PushSendSummary {
  sent: number;
  failed: number;
  revoked: number;
}

/** Sends to every active subscription of one user and records each attempt. */
export async function sendPushToUser(
  userId: string,
  payload: PushPayload,
  context: PushContext = {},
): Promise<PushSendSummary> {
  configure();
  const store = getDataStore();
  const subscriptions = await store.listPushSubscriptions(userId);
  const summary: PushSendSummary = { sent: 0, failed: 0, revoked: 0 };

  for (const subscription of subscriptions) {
    try {
      await sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        JSON.stringify(payload),
      );
      await store.recordPushDelivery({
        userId,
        subscriptionId: subscription.id,
        reminderId: context.reminderId ?? null,
        noticeId: context.noticeId ?? null,
        status: "sent",
      });
      summary.sent += 1;
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode;
      const expired = statusCode === 404 || statusCode === 410;
      if (expired) {
        await store.revokePushSubscription(userId, subscription.endpoint, new Date().toISOString());
        summary.revoked += 1;
      }
      await store.recordPushDelivery({
        userId,
        subscriptionId: subscription.id,
        reminderId: context.reminderId ?? null,
        noticeId: context.noticeId ?? null,
        status: expired ? "expired" : "failed",
        error: error instanceof Error ? error.message.slice(0, 200) : "delivery failed",
      });
      summary.failed += 1;
    }
  }
  return summary;
}
