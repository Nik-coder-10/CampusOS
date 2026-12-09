import { NextResponse } from "next/server";
import {
  CSRF_COOKIE,
  SESSION_COOKIE,
  csrfCookieOptions,
  loginSchema,
  sessionCookieOptions,
} from "@campusos/auth";
import { login } from "@/lib/auth/session";
import { badRequest } from "@/lib/api";
import { authErrorResponse } from "@/lib/auth/http";
import { checkRateLimit } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid login details");
  const rate = await checkRateLimit(`login:${parsed.data.email}`, 10, 15 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many login attempts" }, { status: 429 });
  }
  try {
    const result = await login(parsed.data);
    const production = process.env.NODE_ENV === "production";
    const response = NextResponse.json({
      user: { email: result.user.email, name: result.user.name, role: result.user.role },
    });
    response.cookies.set(SESSION_COOKIE, result.token, sessionCookieOptions(production));
    response.cookies.set(CSRF_COOKIE, result.csrf, csrfCookieOptions(production));
    return response;
  } catch (error) {
    return authErrorResponse(error);
  }
}
