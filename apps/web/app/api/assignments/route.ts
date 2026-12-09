import { z } from "zod";
import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { sortAssignmentsByDeadline } from "@campusos/shared-types";
import { scheduleRemindersForUser } from "@campusos/worker/reminders";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, notFound, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

const statusSchema = z.enum(["pending", "in_progress", "prepared", "submitted", "overdue", "graded"]);

const createSchema = z.object({
  title: z.string().min(1).max(160),
  subjectCode: z.string().min(1).max(40),
  subjectName: z.string().min(1).max(120),
  description: z.string().max(2000).default(""),
  dueAt: z.string().refine((value) => !Number.isNaN(new Date(value).getTime()), "Invalid deadline"),
  status: statusSchema.default("pending"),
  maxFileSizeMb: z.number().int().positive().max(50).default(10),
  allowedMimeTypes: z.array(z.string()).min(1).default(["application/pdf"]),
});

export async function GET(request: Request) {
  try {
    const userId = await requireUserId();
    const statusParam = new URL(request.url).searchParams.get("status");
    const status = statusSchema.safeParse(statusParam);
    const assignments = await getDataStore().listAssignments(userId);
    const filtered = status.success
      ? assignments.filter((item) => item.status === status.data)
      : assignments;
    return NextResponse.json({ assignments: sortAssignmentsByDeadline(filtered) });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid assignment", parsed.error.issues);
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    const assignment = await getDataStore().createAssignment(userId, {
      ...parsed.data,
      source: "manual",
    });
    await scheduleRemindersForUser(getDataStore(), userId);
    await getDataStore().appendAudit(userId, "ASSIGNMENT_CREATE", { assignmentId: assignment.id });
    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const id = typeof body === "object" && body !== null && "id" in body ? String(body.id) : "";
  if (!id) return badRequest("Missing id");
  const parsed = createSchema.partial().safeParse(body);
  if (!parsed.success) return badRequest("Invalid assignment update", parsed.error.issues);
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    const assignment = await getDataStore().updateAssignment(userId, id, parsed.data);
    if (!assignment) return notFound();
    await scheduleRemindersForUser(getDataStore(), userId);
    await getDataStore().appendAudit(userId, "ASSIGNMENT_UPDATE", { assignmentId: id });
    return NextResponse.json({ assignment });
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
    const removed = await getDataStore().deleteAssignment(userId, id);
    if (!removed) return notFound();
    await scheduleRemindersForUser(getDataStore(), userId);
    return NextResponse.json({ removed: true });
  } catch (error) {
    return serverError(error);
  }
}
