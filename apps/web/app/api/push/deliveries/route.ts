import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { requireUserId } from "@/lib/auth/session";
import { serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({
      deliveries: await getDataStore().listPushDeliveries(await requireUserId()),
    });
  } catch (error) {
    return serverError(error);
  }
}
