import { LocalJsonStore } from "./local-store.ts";
import { PrismaDataStore } from "./prisma-store.ts";
import type { DataStore } from "./store-types.ts";

let cached: DataStore | null = null;

/**
 * Prisma is used when DATABASE_URL is configured. Otherwise a clearly-labelled
 * local JSON store keeps local development functional without a database.
 */
export function getDataStore(): DataStore {
  if (cached) return cached;
  cached = process.env.DATABASE_URL ? new PrismaDataStore() : new LocalJsonStore();
  return cached;
}

export type { DataStore } from "./store-types.ts";
export * from "./store-types.ts";
export { LocalJsonStore, defaultPreference } from "./local-store.ts";
export { PrismaDataStore } from "./prisma-store.ts";
