import { readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import {
  createDocumentProcessor,
  getObjectStorage,
  storeUpload,
  validatePdfUpload,
} from "@campusos/document-processing";
import { requireCsrf, requireUserId } from "@/lib/auth/session";
import { badRequest, notFound, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

function stagingRoot(): string {
  return process.env.CAMPUSOS_STAGING_DIR ?? path.join(os.tmpdir(), "campusos-staging");
}

function optimizedPathFor(originalRelative: string): string {
  const normalized = originalRelative.replace(/\\/g, "/");
  return `${path.posix.dirname(normalized)}/${path.posix.basename(normalized, ".pdf")}.optimized.pdf`;
}

export async function GET() {
  try {
    return NextResponse.json({
      documents: await getDataStore().listDocuments(await requireUserId()),
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireCsrf(request);
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return badRequest("PDF file is required");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const validation = validatePdfUpload({
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: bytes.length,
      bytes,
    });
    if (!validation.ok) return badRequest(validation.reason);

    const userId = await requireUserId();
    const staged = await storeUpload(stagingRoot(), userId, file.name, bytes);
    const storage = getObjectStorage();
    await storage.put(userId, staged.relativePath, bytes);

    const document = await getDataStore().createDocument(userId, {
      originalName: file.name,
      originalPath: staged.relativePath,
      originalBytes: bytes.length,
      mimeType: "application/pdf",
      sha256: validation.sha256,
      state: "validated",
    });
    await getDataStore().appendAudit(userId, "FILE_UPLOAD", {
      documentId: document.id,
      bytes: bytes.length,
      storage: storage.id,
    });

    let processing: unknown = null;
    if (form.get("compress") === "true") {
      const processor = createDocumentProcessor(stagingRoot());
      const result = await processor.process({ relativePath: staged.relativePath });
      if (result.ok) {
        const optimizedRelative = optimizedPathFor(staged.relativePath);
        const optimizedBytes = new Uint8Array(
          await readFile(path.join(stagingRoot(), optimizedRelative)),
        );
        await storage.put(userId, optimizedRelative, optimizedBytes);
        await getDataStore().updateDocument(userId, document.id, {
          state: "processed",
          optimizedPath: optimizedRelative,
          optimizedBytes: result.optimizedBytes,
        });
      } else {
        await getDataStore().updateDocument(userId, document.id, {
          state: "failed",
          errorMessage: result.reason,
        });
      }
      processing = result;
      await getDataStore().appendAudit(userId, "DOCUMENT_PROCESS", {
        documentId: document.id,
        ok: result.ok,
      });
    }

    await rm(staged.absolutePath, { force: true });
    await rm(path.join(stagingRoot(), optimizedPathFor(staged.relativePath)), { force: true });
    return NextResponse.json(
      { document: await getDataStore().getDocument(userId, document.id), processing },
      { status: 201 },
    );
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireCsrf(request);
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return badRequest("Missing id");
    const userId = await requireUserId();
    const document = await getDataStore().getDocument(userId, id);
    if (!document) return notFound();
    const storage = getObjectStorage();
    await storage.remove(userId, document.originalPath);
    if (document.optimizedPath) await storage.remove(userId, document.optimizedPath);
    const removed = await getDataStore().deleteDocument(userId, id);
    await getDataStore().appendAudit(userId, "FILE_UPLOAD", {
      documentId: id,
      deleted: removed,
    });
    return NextResponse.json({ removed });
  } catch (error) {
    return serverError(error);
  }
}
