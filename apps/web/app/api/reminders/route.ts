import { z } from "zod";
import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { dispatchDueReminders, scheduleRemindersForUser } from "@campusos/worker/reminders";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await requireUserId();
    const [preferences, reminders] = await Promise.all([
      getDataStore().getReminderPreference(userId),
      getDataStore().listReminders(userId),
    ]);
    return NextResponse.json({ preferences, reminders });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({ action: "sync" }));
  const action = typeof body === "object" && body !== null && "action" in body ? body.action : "sync";
  if (action !== "sync" && action !== "dispatch") return badRequest("Unknown reminder action");
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    const result = action === "sync"
      ? await scheduleRemindersForUser(getDataStore(), userId)
      : await dispatchDueReminders(getDataStore());
    await getDataStore().appendAudit(userId, "REMINDER_SCHEDULE", { action });
    return NextResponse.json({ action, result });
  } catch (error) {
    return serverError(error);
  }
}

export async function PATCH(request: Request) {
  const schema = z.object({
    enabled: z.boolean().optional(),
    days7: z.boolean().optional(),
    days3: z.boolean().optional(),
    hours24: z.boolean().optional(),
    hours1: z.boolean().optional(),
    inApp: z.boolean().optional(),
    webPush: z.boolean().optional(),
    timeZone: z.string().min(1).max(64).optional(),
  });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid preferences", parsed.error.issues);
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    const preferences = await getDataStore().upsertReminderPreference(userId, parsed.data);
    await scheduleRemindersForUser(getDataStore(), userId);
    await getDataStore().appendAudit(userId, "SETTINGS_UPDATE", { scope: "reminders" });
    return NextResponse.json({ preferences });
  } catch (error) {
    return serverError(error);
  }
}
