import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { getObjectStorage } from "@campusos/document-processing";
import { requireUserId } from "@/lib/auth/session";
import { badRequest, notFound, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Short-lived signed URL; ownership is always checked server-side. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) return badRequest("Missing id");
  try {
    const userId = await requireUserId();
    const document = await getDataStore().getDocument(userId, id);
    if (!document) return notFound();
    const variant = url.searchParams.get("variant") === "optimized" ? "optimized" : "original";
    const objectPath = variant === "optimized" ? document.optimizedPath : document.originalPath;
    if (!objectPath) return badRequest("Requested variant is not available");
    const signed = await getObjectStorage().signedUrl(userId, objectPath, 60);
    return NextResponse.json({ url: signed, expiresInSeconds: 60, variant });
  } catch (error) {
    return serverError(error);
  }
}
