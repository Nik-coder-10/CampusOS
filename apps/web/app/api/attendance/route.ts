import { z } from "zod";
import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { attendanceProjections, overallAttendance } from "@campusos/shared-types";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

const recordSchema = z.object({
  subjectCode: z.string().min(1).max(40),
  subjectName: z.string().min(1).max(120),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["present", "absent", "late", "excused"]),
});

export async function GET() {
  try {
    const userId = await requireUserId();
    const records = await getDataStore().listAttendance(userId);
    const imports = await getDataStore().listAttendanceImports(userId);
    return NextResponse.json({
      records,
      imports,
      totals: overallAttendance(records),
      projections: attendanceProjections(records, undefined, "imported"),
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const parsed = recordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid attendance record");
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    const record = {
      ...parsed.data,
      id: `att-${globalThis.crypto.randomUUID()}`,
      source: "manual" as const,
    };
    const result = await getDataStore().addAttendance(userId, [record]);
    await getDataStore().appendAudit(userId, "ATTENDANCE_IMPORT", { action: "manual-add", count: 1 });
    return NextResponse.json({ record: result.records[0] }, { status: 201 });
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
    const removed = await getDataStore().deleteAttendance(userId, id);
    return NextResponse.json({ removed });
  } catch (error) {
    return serverError(error);
  }
}
