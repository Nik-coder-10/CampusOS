import path from "node:path";
import { z } from "zod";
import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { sendPushToUser } from "@campusos/push";
import { storeUpload, validatePdfUpload } from "@campusos/document-processing";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, notFound, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

const categorySchema = z.enum(["academic", "administrative", "exam", "event", "placement"]);
const createSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(5000),
  category: categorySchema,
  publishedAt: z.string().refine((value) => !Number.isNaN(new Date(value).getTime()), "Invalid date"),
  isPinned: z.boolean().default(false),
});

function storageRoot(): string {
  return process.env.CAMPUSOS_STORAGE_DIR ?? path.join(process.cwd(), ".local-storage");
}

async function saveAttachment(userId: string, file: File) {
  if (file.size === 0) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const validation = validatePdfUpload({
    fileName: file.name,
    mimeType: file.type || "application/pdf",
    sizeBytes: bytes.length,
    bytes,
  });
  if (!validation.ok) throw new Error(validation.reason);
  const stored = await storeUpload(storageRoot(), userId, file.name, bytes);
  return { attachmentPath: stored.relativePath, attachmentName: file.name };
}

export async function GET(request: Request) {
  try {
    const userId = await requireUserId();
    const category = categorySchema.safeParse(new URL(request.url).searchParams.get("category"));
    const notices = await getDataStore().listNotices(userId);
    return NextResponse.json({
      notices: category.success ? notices.filter((item) => item.category === category.data) : notices,
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    const contentType = request.headers.get("content-type") ?? "";
    let raw: Record<string, unknown>;
    let attachment: { attachmentPath: string; attachmentName: string } | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      raw = {
        title: String(form.get("title") ?? ""),
        body: String(form.get("body") ?? ""),
        category: String(form.get("category") ?? ""),
        publishedAt: String(form.get("publishedAt") ?? new Date().toISOString()),
        isPinned: form.get("isPinned") === "true",
      };
      const file = form.get("attachment");
      if (file instanceof File) attachment = await saveAttachment(userId, file);
    } else {
      raw = (await request.json().catch(() => null)) as Record<string, unknown>;
    }

    const parsed = createSchema.safeParse(raw);
    if (!parsed.success) return badRequest("Invalid notice", parsed.error.issues);
    const notice = await getDataStore().createNotice(userId, {
      ...parsed.data,
      source: "manual",
      attachmentPath: attachment?.attachmentPath ?? null,
      attachmentName: attachment?.attachmentName ?? null,
    });
    await getDataStore().appendAudit(userId, "NOTICE_CREATE", { noticeId: notice.id });
    try {
      await sendPushToUser(
        userId,
        { title: "New notice", body: notice.title, url: "/notices" },
        { noticeId: notice.id },
      );
    } catch {
      // Push is optional; notice creation already succeeded.
    }
    return NextResponse.json({ notice }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && /PDF|signature|MIME|size|Unsafe/.test(error.message)) {
      return badRequest(error.message);
    }
    return serverError(error);
  }
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const id = typeof body === "object" && body !== null && "id" in body ? String(body.id) : "";
  if (!id) return badRequest("Missing id");
  const patchSchema = z.object({
    isRead: z.boolean().optional(),
    isBookmarked: z.boolean().optional(),
    isPinned: z.boolean().optional(),
  });
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return badRequest("Invalid notice update");
  try {
    await requireCsrf(request);
    const userId = await requireUserId();
    const notice = await getDataStore().updateNotice(userId, id, parsed.data);
    if (!notice) return notFound();
    await getDataStore().appendAudit(userId, "NOTICE_UPDATE", { noticeId: id });
    return NextResponse.json({ notice });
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
    const removed = await getDataStore().deleteNotice(userId, id);
    return NextResponse.json({ removed });
  } catch (error) {
    return serverError(error);
  }
}
