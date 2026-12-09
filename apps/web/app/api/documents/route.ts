import path from "node:path";
import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import {
  createDocumentProcessor,
  storeUpload,
  validatePdfUpload,
} from "@campusos/document-processing";
import { getWriteUserId } from "@/lib/auth/session";
import { badRequest, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

function storageRoot(): string {
  return process.env.CAMPUSOS_STORAGE_DIR ?? path.join(process.cwd(), ".local-storage");
}

export async function GET() {
  try {
    return NextResponse.json({
      documents: await getDataStore().listDocuments(await getWriteUserId()),
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  try {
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

    const userId = await getWriteUserId();
    const stored = await storeUpload(storageRoot(), userId, file.name, bytes);
    const document = await getDataStore().createDocument(userId, {
      originalName: file.name,
      originalPath: stored.relativePath,
      originalBytes: stored.originalBytes,
      mimeType: "application/pdf",
      sha256: validation.sha256,
      state: "validated",
    });
    await getDataStore().appendAudit(userId, "FILE_UPLOAD", {
      documentId: document.id,
      bytes: stored.originalBytes,
    });

    let processing: unknown = null;
    if (form.get("compress") === "true") {
      const processor = createDocumentProcessor(storageRoot());
      const result = await processor.process({ relativePath: stored.relativePath });
      if (result.ok) {
        await getDataStore().updateDocument(userId, document.id, {
          state: "processed",
          optimizedPath: `${path.posix.dirname(stored.relativePath)}/${path.posix.basename(stored.relativePath, ".pdf")}.optimized.pdf`,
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

    const updated = await getDataStore().getDocument(userId, document.id);
    return NextResponse.json({ document: updated, processing }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
