import { NextResponse } from "next/server";
import { tokenSchema } from "@campusos/auth";
import { verifyEmail } from "@/lib/auth/session";
import { badRequest } from "@/lib/api";
import { authErrorResponse } from "@/lib/auth/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const parsed = tokenSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid token");
  try {
    await verifyEmail(parsed.data.token);
    return NextResponse.json({ message: "Email verified. You can now sign in." });
  } catch (error) {
    return authErrorResponse(error);
  }
}
