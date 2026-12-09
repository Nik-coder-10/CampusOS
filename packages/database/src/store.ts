import { LocalJsonStore } from "./local-store.ts";
import { PrismaDataStore } from "./prisma-store.ts";
import type { DataStore } from "./store-types.ts";

let cached: DataStore | null = null;

/**
 * Production always requires PostgreSQL. The JSON store is an explicit local
 * development aid and can additionally be disabled with
 * CAMPUSOS_STORAGE_BACKEND=prisma.
 */
export function getDataStore(): DataStore {
  if (cached) return cached;
  if (process.env.DATABASE_URL) {
    cached = new PrismaDataStore();
    return cached;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "DATABASE_URL is required in production. The JSON fallback is development-only.",
    );
  }
  if (process.env.CAMPUSOS_STORAGE_BACKEND === "prisma") {
    throw new Error(
      "CAMPUSOS_STORAGE_BACKEND=prisma requires DATABASE_URL.",
    );
  }
  console.warn("[campusos] using development JSON store; set DATABASE_URL for PostgreSQL.");
  cached = new LocalJsonStore();
  return cached;
}

export type { DataStore } from "./store-types.ts";
export * from "./store-types.ts";
export { LocalJsonStore, defaultPreference } from "./local-store.ts";
export { PrismaDataStore } from "./prisma-store.ts";
