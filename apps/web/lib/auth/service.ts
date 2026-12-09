import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  CSRF_COOKIE,
  SESSION_COOKIE,
  createCsrfToken,
  hashToken,
  randomToken,
  verifyCsrfToken,
  verifyPassword,
  hashPassword,
} from "@campusos/auth";
import { getDataStore, type AuthUser, type SessionRecord } from "@campusos/database";
import { getEmailProvider } from "./email";

export class AuthError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

function csrfSecret(): string {
  const secret = process.env.CSRF_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("CSRF_SECRET is required in production");
  }
  return secret ?? "development-csrf-secret-change-me";
}

function tokenExpiry(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

export interface SessionContext {
  user: AuthUser;
  session: SessionRecord;
  token: string;
}

export async function getSessionContext(): Promise<SessionContext | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await getDataStore().getSessionByTokenHash(hashToken(token));
  if (!session || session.revokedAt || new Date(session.expiresAt).getTime() <= Date.now()) {
    return null;
  }
  const user = await getDataStore().getUserById(session.userId);
  if (!user) return null;
  await getDataStore().touchSession(session.id, new Date().toISOString());
  return { user, session, token };
}

export async function requireUserId(): Promise<string> {
  const context = await getSessionContext();
  if (!context) throw new AuthError("Authentication required", 401);
  return context.user.id;
}

export async function requirePageUser(): Promise<AuthUser> {
  const context = await getSessionContext();
  if (!context) redirect("/login");
  if (!context.user.emailVerifiedAt) redirect("/verify-email");
  return context.user;
}

export async function requireCsrf(request: Request): Promise<void> {
  const context = await getSessionContext();
  if (!context) throw new AuthError("Authentication required", 401);
  const jar = await cookies();
  const cookieToken = jar.get(CSRF_COOKIE)?.value;
  const headerToken = request.headers.get("x-csrf-token");
  if (
    !cookieToken ||
    !headerToken ||
    cookieToken !== headerToken ||
    !verifyCsrfToken(csrfSecret(), context.session.id, headerToken)
  ) {
    throw new AuthError("Invalid CSRF token", 403);
  }
}

async function requestMetadata() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return {
    ipHash: createHash("sha256").update(ip).digest("hex"),
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
  };
}

export async function register(input: {
  name: string;
  email: string;
  password: string;
}): Promise<void> {
  const store = getDataStore();
  const existing = await store.getUserByEmail(input.email);
  if (existing) return; // Prevent account enumeration.
  const user = await store.createUser({
    email: input.email,
    name: input.name,
    passwordHash: hashPassword(input.password),
  });
  const token = randomToken();
  await store.createEmailToken({
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: tokenExpiry(24),
  });
  await store.appendAudit(user.id, "REGISTER", { verified: false });
  await getEmailProvider().sendVerification(user.email, token);
}

export async function verifyEmail(token: string): Promise<void> {
  const store = getDataStore();
  const record = await store.consumeEmailToken(hashToken(token), new Date().toISOString());
  if (!record) throw new AuthError("Invalid or expired verification token", 400);
  await store.markEmailVerified(record.userId, new Date().toISOString());
  await store.appendAudit(record.userId, "EMAIL_VERIFY", { ok: true });
}

export async function login(input: { email: string; password: string }) {
  const store = getDataStore();
  const user = await store.getUserByEmail(input.email);
  if (!user) throw new AuthError("Invalid email or password", 401);
  if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
    throw new AuthError("Account temporarily locked. Try again later.", 423);
  }
  if (!verifyPassword(user.passwordHash, input.password)) {
    const attempts = user.failedLoginAttempts + 1;
    const lockUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
    await store.recordFailedLogin(user.id, new Date().toISOString(), lockUntil);
    await store.appendAudit(user.id, "LOGIN_FAILED", { reason: "bad credentials" });
    throw new AuthError("Invalid email or password", 401);
  }
  if (!user.emailVerifiedAt) throw new AuthError("Verify your email before signing in", 403);

  await store.clearLoginFailures(user.id);
  const token = randomToken();
  const metadata = await requestMetadata();
  const session = await store.createSession({
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: tokenExpiry(12),
    ...metadata,
  });
  await store.appendAudit(user.id, "LOGIN", { sessionId: session.id });
  return { token, csrf: createCsrfToken(csrfSecret(), session.id), user };
}

export async function logout(): Promise<void> {
  const context = await getSessionContext();
  if (!context) return;
  await getDataStore().revokeSession(context.session.id, new Date().toISOString());
  await getDataStore().appendAudit(context.user.id, "LOGOUT", { sessionId: context.session.id });
}

export async function logoutAll(): Promise<void> {
  const context = await getSessionContext();
  if (!context) return;
  await getDataStore().revokeAllSessions(context.user.id, new Date().toISOString());
  await getDataStore().appendAudit(context.user.id, "LOGOUT_ALL", {});
}

export async function requestPasswordReset(email: string): Promise<void> {
  const store = getDataStore();
  const user = await store.getUserByEmail(email);
  if (!user) return; // Prevent enumeration.
  const token = randomToken();
  await store.createResetToken({
    userId: user.id,
    tokenHash: hashToken(token),
    expiresAt: tokenExpiry(1),
  });
  await store.appendAudit(user.id, "PASSWORD_RESET_REQUEST", {});
  await getEmailProvider().sendPasswordReset(user.email, token);
}

export async function resetPassword(token: string, password: string): Promise<void> {
  const store = getDataStore();
  const record = await store.consumeResetToken(hashToken(token), new Date().toISOString());
  if (!record) throw new AuthError("Invalid or expired reset token", 400);
  await store.setPasswordHash(record.userId, hashPassword(password));
  await store.revokeAllSessions(record.userId, new Date().toISOString());
  await store.appendAudit(record.userId, "PASSWORD_RESET_COMPLETE", {});
}
