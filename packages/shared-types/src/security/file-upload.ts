import { z } from "zod";

/**
 * Conservative metadata-only preflight rules. A real upload must additionally
 * verify content by magic bytes in a server-side service before storage.
 */
export const FILE_UPLOAD_LIMITS = {
  maxBytes: 10 * 1024 * 1024,
  allowedExtensions: ["pdf", "doc", "docx", "ppt", "pptx", "txt", "zip"] as const,
  allowedMimeTypes: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/plain",
    "application/zip",
  ] as const,
} as const;

export const fileMetadataSchema = z.object({
  fileName: z
    .string()
    .min(1)
    .max(255)
    .regex(/^[^\\/:*?"<>|]+$/, "File name contains invalid characters"),
  mimeType: z.string().min(1).max(100),
  sizeBytes: z.number().int().positive().max(FILE_UPLOAD_LIMITS.maxBytes),
});
export type FileMetadata = z.infer<typeof fileMetadataSchema>;

export type FileValidationResult = { ok: true } | { ok: false; reason: string };

export function validateFileMetadata(metadata: FileMetadata): FileValidationResult {
  const extension = metadata.fileName.split(".").pop()?.toLowerCase() ?? "";
  const extensions: readonly string[] = FILE_UPLOAD_LIMITS.allowedExtensions;
  const mimeTypes: readonly string[] = FILE_UPLOAD_LIMITS.allowedMimeTypes;

  if (!extensions.includes(extension)) {
    return { ok: false, reason: `File extension '.${extension}' is not allowed` };
  }
  if (!mimeTypes.includes(metadata.mimeType)) {
    return { ok: false, reason: `MIME type '${metadata.mimeType}' is not allowed` };
  }
  if (metadata.sizeBytes > FILE_UPLOAD_LIMITS.maxBytes) {
    return { ok: false, reason: "File exceeds the 10 MB limit" };
  }
  return { ok: true };
}
