import { NextResponse } from "next/server";
import { registerSchema } from "@campusos/auth";
import { register } from "@/lib/auth/session";
import { badRequest } from "@/lib/api";
import { authErrorResponse } from "@/lib/auth/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid registration details", parsed.error.issues);
  try {
    await register(parsed.data);
    return NextResponse.json({ message: "If this email is new, a verification link has been sent." }, { status: 201 });
  } catch (error) {
    return authErrorResponse(error);
  }
}
