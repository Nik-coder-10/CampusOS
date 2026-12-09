import { createHash } from "node:crypto";
import type { PdfValidationInput, ValidationResult } from "./types.ts";

export const PDF_LIMITS = {
  maxBytes: 10 * 1024 * 1024,
  mimeType: "application/pdf",
  extension: "pdf",
} as const;

export function hasPdfSignature(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(Buffer.from(bytes)).digest("hex");
}

/** PDF-only validation: metadata, size and magic bytes must all agree. */
export function validatePdfUpload(
  input: PdfValidationInput,
  maxBytes = PDF_LIMITS.maxBytes,
): ValidationResult {
  if (/[\\/]/.test(input.fileName) || input.fileName === "." || input.fileName === "..") {
    return { ok: false, reason: "Unsafe file name" };
  }
  const extension = input.fileName.split(".").pop()?.toLowerCase() ?? "";
  if (extension !== PDF_LIMITS.extension) {
    return { ok: false, reason: "Only PDF files are accepted" };
  }
  if (input.mimeType.toLowerCase() !== PDF_LIMITS.mimeType) {
    return { ok: false, reason: "MIME type must be application/pdf" };
  }
  if (input.sizeBytes <= 0) return { ok: false, reason: "File is empty" };
  if (input.sizeBytes > maxBytes) return { ok: false, reason: "File exceeds the configured size limit" };
  if (input.bytes.length !== input.sizeBytes) {
    return { ok: false, reason: "Declared size does not match file contents" };
  }
  if (!hasPdfSignature(input.bytes)) {
    return { ok: false, reason: "File does not have a valid PDF signature" };
  }
  return {
    ok: true,
    fileName: input.fileName,
    originalBytes: input.sizeBytes,
    sha256: sha256(input.bytes),
  };
}
