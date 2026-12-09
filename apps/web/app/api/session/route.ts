import { z } from "zod";
import { NextResponse } from "next/server";
import { DEMO_USER_IDS, getRequestUserId } from "@/lib/auth/session";
import { badRequest } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    userId: await getRequestUserId(),
    mode: "development-identity-shim",
    isRealAuthentication: false,
  });
}

export async function POST(request: Request) {
  const parsed = z.object({ userId: z.enum(DEMO_USER_IDS) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Unknown demo user");
  return NextResponse.json(
    { userId: parsed.data.userId, isRealAuthentication: false },
    {
      headers: {
        "Set-Cookie": `campusos_user=${parsed.data.userId}; Path=/; HttpOnly; SameSite=Lax`,
      },
    },
  );
}
