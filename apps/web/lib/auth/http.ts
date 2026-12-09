import { NextResponse } from "next/server";
import { AuthError } from "./service";
import { serverError } from "@/lib/api";

export function authErrorResponse(error: unknown) {
  if (error instanceof AuthError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  return serverError(error);
}
