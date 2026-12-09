import { NextResponse } from "next/server";
import { resetConfirmSchema } from "@campusos/auth";
import { resetPassword } from "@/lib/auth/session";
import { badRequest } from "@/lib/api";
import { authErrorResponse } from "@/lib/auth/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const parsed = resetConfirmSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid reset details");
  try {
    await resetPassword(parsed.data.token, parsed.data.password);
    return NextResponse.json({ message: "Password updated. Please sign in." });
  } catch (error) {
    return authErrorResponse(error);
  }
}
