import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/** Legacy path kept only as a read-only session check. */
export async function GET() {
  const context = await getSessionContext();
  if (!context) return NextResponse.json({ authenticated: false }, { status: 401 });
  return NextResponse.json({
    authenticated: true,
    emailVerified: Boolean(context.user.emailVerifiedAt),
    role: context.user.role,
  });
}

export async function POST() {
  return NextResponse.json({ error: "The development identity shim was removed." }, { status: 410 });
}
