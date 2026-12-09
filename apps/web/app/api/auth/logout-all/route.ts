import { NextResponse } from "next/server";
import { CSRF_COOKIE, SESSION_COOKIE } from "@campusos/auth";
import { logoutAll, requireCsrf } from "@/lib/auth/session";
import { authErrorResponse } from "@/lib/auth/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    await requireCsrf(request);
    await logoutAll();
    const response = NextResponse.json({ ok: true });
    response.cookies.delete(SESSION_COOKIE);
    response.cookies.delete(CSRF_COOKIE);
    return response;
  } catch (error) {
    return authErrorResponse(error);
  }
}
