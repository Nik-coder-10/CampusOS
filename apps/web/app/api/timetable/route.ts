import { z } from "zod";
import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, notFound, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

const schema = z.object({
  title: z.string().min(1).max(160),
  subjectCode: z.string().max(40).nullable().default(null),
  startsAt: z.string().refine((value) => !Number.isNaN(new Date(value).getTime()), "Invalid start"),
  endsAt: z.string().refine((value) => !Number.isNaN(new Date(value).getTime()), "Invalid end"),
  location: z.string().max(120).default(""),
  instructor: z.string().max(120).nullable().default(null),
  kind: z.enum(["class", "lab", "exam", "event"]).default("class"),
});

export async function GET() {
  try {
    const userId = await requireUserId();
    return NextResponse.json({ events: await getDataStore().listTimetable(userId) });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid timetable event", parsed.error.issues);
  if (new Date(parsed.data.endsAt) <= new Date(parsed.data.startsAt)) {
    return badRequest("End time must be after start time");
  }
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    const event = await getDataStore().createTimetable(userId, { ...parsed.data, source: "manual" });
    await getDataStore().appendAudit(userId, "TIMETABLE_CREATE", { eventId: event.id });
    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const id = typeof body === "object" && body !== null && "id" in body ? String(body.id) : "";
  if (!id) return badRequest("Missing id");
  const parsed = schema.partial().safeParse(body);
  if (!parsed.success) return badRequest("Invalid update", parsed.error.issues);
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    const event = await getDataStore().updateTimetable(userId, id, parsed.data);
    if (!event) return notFound();
    await getDataStore().appendAudit(userId, "TIMETABLE_UPDATE", { eventId: id });
    return NextResponse.json({ event });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return badRequest("Missing id");
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    return NextResponse.json({ removed: await getDataStore().deleteTimetable(userId, id) });
  } catch (error) {
    return serverError(error);
  }
}
