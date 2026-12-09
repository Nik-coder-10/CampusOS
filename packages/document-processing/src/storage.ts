import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { resolveSafePath } from "./file-store.ts";

export interface StoredObject {
  path: string;
  sizeBytes: number;
}

export interface ObjectStorage {
  readonly id: string;
  put(userId: string, relativePath: string, bytes: Uint8Array): Promise<StoredObject>;
  get(userId: string, relativePath: string): Promise<Uint8Array | null>;
  signedUrl(userId: string, relativePath: string, expiresInSeconds: number): Promise<string>;
  remove(userId: string, relativePath: string): Promise<void>;
}

function ownedPath(userId: string, relativePath: string): string {
  const cleanUser = userId.replace(/[^A-Za-z0-9_-]/g, "_");
  const normalized = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized.startsWith(`${cleanUser}/`)) {
    throw new Error("Object is not owned by this user");
  }
  return normalized;
}

/** Development-only filesystem provider. Never used in production. */
export class LocalObjectStorage implements ObjectStorage {
  readonly id = "local-dev";

  private readonly rootDir: string;

  constructor(rootDir: string) {
    this.rootDir = rootDir;
  }

  async put(userId: string, relativePath: string, bytes: Uint8Array): Promise<StoredObject> {
    const full = resolveSafePath(this.rootDir, ownedPath(userId, relativePath));
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, bytes);
    return { path: relativePath, sizeBytes: bytes.length };
  }

  async get(userId: string, relativePath: string): Promise<Uint8Array | null> {
    try {
      return new Uint8Array(await readFile(resolveSafePath(this.rootDir, ownedPath(userId, relativePath))));
    } catch {
      return null;
    }
  }

  async signedUrl(
    _userId: string,
    _relativePath: string,
    _expiresInSeconds: number,
  ): Promise<string> {
    throw new Error("Local development storage does not issue signed URLs");
  }

  async remove(userId: string, relativePath: string): Promise<void> {
    await rm(resolveSafePath(this.rootDir, ownedPath(userId, relativePath)), { force: true });
  }
}

/** Private Supabase bucket. All paths are user-prefixed and signed URLs expire. */
export class SupabaseObjectStorage implements ObjectStorage {
  readonly id = "supabase-private";
  private readonly client: ReturnType<typeof createClient>;
  private readonly bucket: string;

  constructor(url: string, serviceRoleKey: string, bucket: string) {
    this.client = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
    this.bucket = bucket;
  }

  async put(userId: string, relativePath: string, bytes: Uint8Array): Promise<StoredObject> {
    const target = ownedPath(userId, relativePath);
    const { error } = await this.client.storage.from(this.bucket).upload(target, bytes, {
      contentType: "application/pdf",
      upsert: false,
    });
    if (error) throw new Error(`Storage upload failed: ${error.message}`);
    return { path: target, sizeBytes: bytes.length };
  }

  async get(userId: string, relativePath: string): Promise<Uint8Array | null> {
    const { data, error } = await this.client.storage
      .from(this.bucket)
      .download(ownedPath(userId, relativePath));
    if (error || !data) return null;
    return new Uint8Array(await data.arrayBuffer());
  }

  async signedUrl(userId: string, relativePath: string, expiresInSeconds: number): Promise<string> {
    const { data, error } = await this.client.storage
      .from(this.bucket)
      .createSignedUrl(ownedPath(userId, relativePath), Math.min(300, Math.max(30, expiresInSeconds)));
    if (error || !data) throw new Error("Could not create a signed URL");
    return data.signedUrl;
  }

  async remove(userId: string, relativePath: string): Promise<void> {
    const { error } = await this.client.storage
      .from(this.bucket)
      .remove([ownedPath(userId, relativePath)]);
    if (error) throw new Error(`Storage deletion failed: ${error.message}`);
  }
}

export function getObjectStorage(): ObjectStorage {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    return new SupabaseObjectStorage(url, key, process.env.SUPABASE_BUCKET ?? "assignment-submissions-private");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in production");
  }
  return new LocalObjectStorage(
    process.env.CAMPUSOS_STORAGE_DIR ?? path.join(process.cwd(), ".local-storage"),
  );
}
