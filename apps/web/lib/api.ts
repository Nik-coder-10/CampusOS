import { NextResponse } from "next/server";

export function badRequest(message: string, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status: 400 });
}

export function notFound(message = "Resource not found") {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function serverError(error: unknown) {
  // AuthError is detected structurally to avoid a circular import.
  if (error instanceof Error && error.name === "AuthError") {
    const status = (error as Error & { status?: number }).status;
    if (typeof status === "number") {
      return NextResponse.json({ error: error.message }, { status });
    }
  }
  // Never log request bodies, tokens or ERP credentials.
  console.error("[api]", error instanceof Error ? error.message : "unknown error");
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
