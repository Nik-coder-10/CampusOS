import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const context = await getSessionContext();
  if (!context) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  return NextResponse.json({
    id: context.user.id,
    email: context.user.email,
    name: context.user.name,
    role: context.user.role,
    emailVerified: Boolean(context.user.emailVerifiedAt),
  });
}
