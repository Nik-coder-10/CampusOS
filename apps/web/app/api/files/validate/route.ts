import {
  createAuditEvent,
  fileMetadataSchema,
  validateFileMetadata,
} from "@campusos/shared-types";
import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { requireCsrf } from "@/lib/auth/session";

/**
 * Metadata-only preflight. It does not accept, store or upload file bytes.
 * No ERP operation is performed.
 */
export async function POST(request: Request) {
  const clientKey = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rate = await checkRateLimit(`file-validate:${clientKey}`);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many validation requests. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    await requireCsrf(request);
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = fileMetadataSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid file metadata.",
        issues: parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  const result = validateFileMetadata(parsed.data);
  const audit = createAuditEvent({
    action: "FILE_VALIDATE",
    actorId: null,
    metadata: {
      fileName: parsed.data.fileName,
      mimeType: parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
      allowed: result.ok,
    },
  });
  console.info("[audit]", JSON.stringify(audit));

  return NextResponse.json({
    ...result,
    mode: "metadata-only",
    note: "Preflight only: no file bytes are uploaded and no ERP submission is attempted.",
  });
}
