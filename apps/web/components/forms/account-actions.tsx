"use client";

import { useState } from "react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@campusos/ui";
import { apiFetch } from "@/lib/client/api";
import { StatusMessage, inputClass, type FormStatus } from "./status-message";

export function AccountActions() {
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<FormStatus | null>(null);
  const [busy, setBusy] = useState(false);

  async function exportData() {
    setBusy(true);
    try {
      const response = await apiFetch("/api/account/export");
      if (!response.ok) throw new Error("Export failed");
      const blob = new Blob([await response.text()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "campusos-export.json";
      anchor.click();
      URL.revokeObjectURL(url);
      setStatus({ type: "success", message: "Your data export has been downloaded." });
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Export failed" });
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount() {
    if (!password) {
      setStatus({ type: "error", message: "Enter your current password to confirm deletion." });
      return;
    }
    setBusy(true);
    try {
      const response = await apiFetch("/api/account", {
        method: "DELETE",
        body: JSON.stringify({ password }),
      });
      const data: { error?: string } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Deletion failed");
      setStatus({ type: "success", message: "Account and stored documents deleted." });
      window.location.href = "/login";
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Deletion failed" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your data</CardTitle>
        <CardDescription>Export or permanently delete your account and documents</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button variant="outline" onClick={exportData} disabled={busy}>Download data export</Button>
        <input
          className={inputClass}
          type="password"
          placeholder="Current password (required for deletion)"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button variant="destructive" onClick={deleteAccount} disabled={busy}>Delete my account</Button>
        <p className="text-[11px] text-muted-foreground">Deletion is irreversible and removes private storage objects, audit identity and all academic records for this account.</p>
        <StatusMessage status={status} />
      </CardContent>
    </Card>
  );
}
