import { NextResponse } from "next/server";
import { resetRequestSchema } from "@campusos/auth";
import { requestPasswordReset } from "@/lib/auth/session";
import { badRequest } from "@/lib/api";
import { authErrorResponse } from "@/lib/auth/http";
import { checkRateLimit } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const parsed = resetRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid email");
  const rate = await checkRateLimit(`reset:${parsed.data.email}`, 3, 15 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  try {
    await requestPasswordReset(parsed.data.email);
    return NextResponse.json({ message: "If the account exists, a reset link has been sent." });
  } catch (error) {
    return authErrorResponse(error);
  }
}
