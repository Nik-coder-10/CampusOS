import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

function safeSegment(value: string): string {
  const cleaned = value.replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "");
  return cleaned.slice(0, 120) || "upload";
}

/** Resolves a relative path and rejects any attempt to leave the storage root. */
export function resolveSafePath(rootDir: string, relativePath: string): string {
  const root = path.resolve(rootDir);
  const candidate = path.resolve(root, relativePath);
  if (candidate !== root && !candidate.startsWith(root + path.sep)) {
    throw new Error("Unsafe storage path: path traversal is not allowed");
  }
  return candidate;
}

export interface StoredUpload {
  relativePath: string;
  absolutePath: string;
  originalBytes: number;
}

export async function storeUpload(
  rootDir: string,
  userId: string,
  originalName: string,
  bytes: Uint8Array,
): Promise<StoredUpload> {
  if (bytes.length === 0) throw new Error("Uploaded file is empty");
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  const relativePath = path.posix.join(
    safeSegment(userId),
    `${safeSegment(id)}-${safeSegment(originalName)}`,
  );
  const absolutePath = resolveSafePath(rootDir, relativePath);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, bytes);
  return { relativePath, absolutePath, originalBytes: bytes.length };
}

export async function readStoredFile(rootDir: string, relativePath: string): Promise<Buffer> {
  return readFile(resolveSafePath(rootDir, relativePath));
}

export async function writeStoredFile(
  rootDir: string,
  relativePath: string,
  bytes: Uint8Array,
): Promise<string> {
  const absolute = resolveSafePath(rootDir, relativePath);
  await mkdir(path.dirname(absolute), { recursive: true });
  await writeFile(absolute, bytes);
  return relativePath;
}

export async function writeOptimizedFile(
  rootDir: string,
  relativePath: string,
  bytes: Uint8Array,
): Promise<string> {
  const parsed = path.posix.parse(relativePath.replace(/\\/g, "/"));
  const optimizedRelative = path.posix.join(
    parsed.dir,
    `${parsed.name}.optimized${parsed.ext || ".pdf"}`,
  );
  const absolute = resolveSafePath(rootDir, optimizedRelative);
  await mkdir(path.dirname(absolute), { recursive: true });
  await writeFile(absolute, bytes);
  return optimizedRelative;
}
