import { PrismaClient } from "@prisma/client";

let singleton: PrismaClient | undefined;

/** Lazily creates the client so importing this package never requires a database. */
export function getPrismaClient(): PrismaClient {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and configure PostgreSQL before using database features.",
    );
  }
  singleton ??= new PrismaClient();
  return singleton;
}
