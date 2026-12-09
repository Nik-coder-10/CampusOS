import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export function randomToken(size = 32): string {
  return randomBytes(size).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Stateless double-submit CSRF token bound to the session id. */
export function createCsrfToken(secret: string, sessionId: string): string {
  return createHmac("sha256", secret).update(sessionId).digest("base64url");
}

export function verifyCsrfToken(secret: string, sessionId: string, token: string): boolean {
  return safeEqual(createCsrfToken(secret, sessionId), token);
}

export const SESSION_COOKIE = "campusos_session";
export const CSRF_COOKIE = "campusos_csrf";
export const SESSION_MAX_AGE_SECONDS = 12 * 60 * 60;

export function sessionCookieOptions(production: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: production,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function csrfCookieOptions(production: boolean) {
  return {
    httpOnly: false,
    sameSite: "lax" as const,
    secure: production,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}
