import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getDataStore } from "@campusos/database";
import type { DocumentAsset } from "@campusos/shared-types";
import { createDocumentProcessor, getObjectStorage } from "@campusos/document-processing";

function stagingRoot(): string {
  return process.env.CAMPUSOS_STAGING_DIR ?? path.join(os.tmpdir(), "campusos-staging");
}

function optimizedPathFor(original: string): string {
  const normalized = original.replace(/\\/g, "/");
  return `${path.posix.dirname(normalized)}/${path.posix.basename(normalized, ".pdf")}.optimized.pdf`;
}

/**
 * Downloads the stored original, optimizes a temporary copy and uploads the
 * optimized PDF to private storage. The original object is never modified.
 */
export async function ensureOptimized(
  userId: string,
  document: DocumentAsset,
): Promise<{ ok: true; optimizedPath: string; optimizedBytes: number } | { ok: false; reason: string }> {
  if (document.optimizedPath && document.optimizedBytes) {
    return {
      ok: true,
      optimizedPath: document.optimizedPath,
      optimizedBytes: document.optimizedBytes,
    };
  }

  const storage = getObjectStorage();
  const original = await storage.get(userId, document.originalPath);
  if (!original) return { ok: false, reason: "Stored original could not be downloaded" };

  const stagedRelative = path.posix.join(userId, `${document.id}-original.pdf`);
  const stagedAbsolute = path.join(stagingRoot(), stagedRelative);
  await mkdir(path.dirname(stagedAbsolute), { recursive: true });
  await writeFile(stagedAbsolute, original);

  const result = await createDocumentProcessor(stagingRoot()).process({
    relativePath: stagedRelative,
  });
  await rm(stagedAbsolute, { force: true });
  if (!result.ok) return result;

  const optimizedRelative = optimizedPathFor(stagedRelative);
  const optimizedBytesBuffer = await readFile(path.join(stagingRoot(), optimizedRelative));
  await rm(path.join(stagingRoot(), optimizedRelative), { force: true });

  const storedPath = optimizedPathFor(document.originalPath);
  await storage.put(userId, storedPath, new Uint8Array(optimizedBytesBuffer));
  await getDataStore().updateDocument(userId, document.id, {
    state: "processed",
    optimizedPath: storedPath,
    optimizedBytes: result.optimizedBytes,
    errorMessage: null,
  });
  await getDataStore().appendAudit(userId, "DOCUMENT_PROCESS", {
    documentId: document.id,
    recovered: true,
  });
  return { ok: true, optimizedPath: storedPath, optimizedBytes: result.optimizedBytes };
}
