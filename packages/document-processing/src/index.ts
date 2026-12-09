import path from "node:path";
import { PdfLibDocumentProcessor } from "./providers/pdf-lib-provider.ts";
import type { DocumentProcessor } from "./types.ts";

export * from "./types.ts";
export * from "./pdf-validation.ts";
export * from "./file-store.ts";
export * from "./storage.ts";
export { PdfLibDocumentProcessor } from "./providers/pdf-lib-provider.ts";

export function createDocumentProcessor(
  storageRoot = process.env.CAMPUSOS_STORAGE_DIR ?? path.join(process.cwd(), ".local-storage"),
): DocumentProcessor {
  return new PdfLibDocumentProcessor(storageRoot);
}
