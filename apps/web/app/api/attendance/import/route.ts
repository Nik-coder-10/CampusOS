import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { parseAttendanceCsv } from "@campusos/shared-types";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    await requireCsrf(request);
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return badRequest("CSV file is required");
    if (file.size > 1024 * 1024) return badRequest("CSV must be smaller than 1 MB");

    const parsed = parseAttendanceCsv(await file.text());
    if (parsed.records.length === 0) {
      return badRequest("No valid attendance rows found", parsed.errors);
    }
    const userId = await requireUserId();
    const result = await getDataStore().addAttendance(userId, parsed.records, {
      fileName: file.name,
      rowCount: parsed.rowCount,
      rejectedCount: parsed.errors.length,
    });
    await getDataStore().appendAudit(userId, "ATTENDANCE_IMPORT", {
      fileName: file.name,
      imported: result.records.length,
      rejected: parsed.errors.length,
    });
    return NextResponse.json({
      imported: result.records.length,
      rejected: parsed.errors.length,
      errors: parsed.errors,
      import: result.import,
    }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
