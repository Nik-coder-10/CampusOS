import { NextResponse } from "next/server";
import { getVapidPublicKey } from "@campusos/push";
import { requireUserId } from "@/lib/auth/session";
import { serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireUserId();
    return NextResponse.json({ publicKey: getVapidPublicKey() });
  } catch (error) {
    return serverError(error);
  }
}
