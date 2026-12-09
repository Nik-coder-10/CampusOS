import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { requireUserId } from "@/lib/auth/session";
import { serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Exports the authenticated student's own data. No password hashes are included. */
export async function GET() {
  try {
    const userId = await requireUserId();
    const data = await getDataStore().exportUserData(userId);
    const { passwordHash: _passwordHash, ...safeUser } = (data.user ?? {}) as Record<string, unknown>;
    return NextResponse.json(
      {
        exportedAt: new Date().toISOString(),
        ...data,
        user: safeUser,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return serverError(error);
  }
}
