import { cookies } from "next/headers";
import { getDataStore } from "@campusos/database";

/**
 * Development identity shim ONLY. It is not authentication: anyone can select
 * a demo user. Real deployment must replace this with institution-approved SSO
 * and server-side authorization before any real student data is stored.
 */
export const DEMO_USER_ID = "demo-student-001";
export const DEMO_USER_IDS = [DEMO_USER_ID, "demo-student-002"] as const;

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export async function getRequestUserId(): Promise<string> {
  const jar = await cookies();
  const value = jar.get("campusos_user")?.value;
  return value && ID_PATTERN.test(value) ? value : DEMO_USER_ID;
}

/** Use in mutations so a Prisma-backed deployment has a valid user row. */
export async function getWriteUserId(): Promise<string> {
  const userId = await getRequestUserId();
  await getDataStore().ensureUser(userId);
  return userId;
}
