"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@campusos/ui";
import { StatusMessage, inputClass, type FormStatus } from "./status-message";

type Mode = "login" | "register" | "verify" | "reset-request" | "reset-confirm";

const COPY: Record<Mode, { title: string; description: string; action: string }> = {
  login: { title: "Sign in", description: "Use your CampusOS account. ERP credentials are never accepted here.", action: "Sign in" },
  register: { title: "Create account", description: "A verification link will be sent to your email.", action: "Create account" },
  verify: { title: "Verify email", description: "Confirm your address to activate the account.", action: "Verify email" },
  "reset-request": { title: "Reset password", description: "We will email a one-hour reset link.", action: "Send reset link" },
  "reset-confirm": { title: "Choose a new password", description: "Enter a new password of at least 12 characters.", action: "Update password" },
};

export function AuthPanel({ mode, token }: { mode: Mode; token?: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<FormStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState({ name: "", email: "", password: "", token: token ?? "" });
  const copy = COPY[mode];

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    const endpoints: Record<Mode, string> = {
      login: "/api/auth/login",
      register: "/api/auth/register",
      verify: "/api/auth/verify-email",
      "reset-request": "/api/auth/password-reset/request",
      "reset-confirm": "/api/auth/password-reset/confirm",
    };
    try {
      const response = await fetch(endpoints[mode], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login"
            ? { email: fields.email, password: fields.password }
            : mode === "register"
              ? { name: fields.name, email: fields.email, password: fields.password }
              : mode === "verify"
                ? { token: fields.token }
                : mode === "reset-request"
                  ? { email: fields.email }
                  : { token: fields.token, password: fields.password },
        ),
      });
      const data: { error?: string; message?: string } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Request failed");
      setStatus({ type: "success", message: data.message ?? "Success." });
      if (mode === "login") {
        router.push("/");
        router.refresh();
      }
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Request failed" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-lg">{copy.title}</CardTitle>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-3">
          {mode === "register" ? (
            <input className={inputClass} placeholder="Full name" value={fields.name} onChange={(e) => setFields({ ...fields, name: e.target.value })} required />
          ) : null}
          {mode === "login" || mode === "register" || mode === "reset-request" ? (
            <input className={inputClass} type="email" placeholder="Email" value={fields.email} onChange={(e) => setFields({ ...fields, email: e.target.value })} required />
          ) : null}
          {mode === "login" || mode === "register" || mode === "reset-confirm" ? (
            <input className={inputClass} type="password" placeholder="Password" value={fields.password} onChange={(e) => setFields({ ...fields, password: e.target.value })} required />
          ) : null}
          {mode === "verify" || mode === "reset-confirm" ? (
            <input className={inputClass} placeholder="Token" value={fields.token} onChange={(e) => setFields({ ...fields, token: e.target.value })} required />
          ) : null}
          <Button type="submit" disabled={busy} className="w-full">{copy.action}</Button>
        </form>
        <StatusMessage status={status} className="mt-3" />
        <div className="mt-4 flex flex-wrap gap-3 text-xs text-accent">
          {mode !== "login" ? <Link href="/login">Sign in</Link> : null}
          {mode !== "register" ? <Link href="/register">Create account</Link> : null}
          {mode !== "reset-request" && mode !== "reset-confirm" ? <Link href="/reset-password">Forgot password?</Link> : null}
        </div>
      </CardContent>
    </Card>
  );
}
