import { PrismaClient } from "@prisma/client";

let singleton: PrismaClient | undefined;

/**
 * Lazily creates the client so importing this package never requires a database
 * (the milestone-1 dashboard runs without PostgreSQL).
 */
export function getPrismaClient(): PrismaClient {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and configure PostgreSQL before using database features.",
    );
  }
  singleton ??= new PrismaClient();
  return singleton;
}

export { PrismaClient } from "@prisma/client";
export type {
  User,
  StudentProfile,
  AttendanceRecord,
  Notice,
  Assignment,
  TimetableEvent,
  ExaminationEvent,
  SyncRun,
  AuditLog,
  ConnectionMetadata,
  Role,
  SyncState,
  AuditAction,
} from "@prisma/client";
