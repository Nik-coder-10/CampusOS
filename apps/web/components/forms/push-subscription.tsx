"use client";

import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@campusos/ui";
import { apiFetch } from "@/lib/client/api";
import { StatusMessage, type FormStatus } from "./status-message";

function urlBase64ToUint8Array(value: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

export function PushSubscriptionCard() {
  const [status, setStatus] = useState<FormStatus | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator && "Notification" in window) {
      setEnabled(Notification.permission === "granted");
      const onControllerChange = () => setEnabled(Notification.permission === "granted");
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
      return () => navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    }
  }, []);

  async function checkForUpdates() {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.update();
    setStatus({ type: "success", message: "Service worker update check complete." });
  }

  async function sendTest() {
    setBusy(true);
    try {
      const response = await apiFetch("/api/push/test", { method: "POST" });
      const data: { error?: string; result?: { sent: number } } = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Test notification failed");
      setStatus({ type: "success", message: `Test notification sent to ${data.result?.sent ?? 0} device(s).` });
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Test failed" });
    } finally {
      setBusy(false);
    }
  }

  async function enable() {
    setBusy(true);
    setStatus(null);
    try {
      if (!("serviceWorker" in navigator) || !("Notification" in window)) {
        throw new Error("Push notifications are not supported by this browser");
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Notification permission was not granted");

      const response = await apiFetch("/api/push/public-key");
      const { publicKey } = (await response.json()) as { publicKey?: string };
      if (!publicKey) throw new Error("Push is not configured on this server");

      const registration =
        (await navigator.serviceWorker.getRegistration()) ??
        (await navigator.serviceWorker.register("/sw.js"));
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
      const saved = await apiFetch("/api/push/subscribe", {
        method: "POST",
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      });
      if (!saved.ok) throw new Error("Could not save the subscription");
      setEnabled(true);
      setStatus({ type: "success", message: "Web Push enabled for this browser." });
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Could not enable push" });
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await apiFetch("/api/push/unsubscribe", {
        method: "POST",
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      await subscription.unsubscribe();
    }
    setEnabled(false);
    setBusy(false);
    setStatus({ type: "success", message: "Push subscription revoked." });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BellRing className="h-4 w-4 text-accent" aria-hidden="true" /> Web Push
        </CardTitle>
        <CardDescription>Deadline and notice alerts on this browser</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          Status: <span className="font-medium">{enabled ? "Enabled" : "Not enabled"}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {enabled ? (
            <Button variant="outline" onClick={disable} disabled={busy}>Disable push</Button>
          ) : (
            <Button onClick={enable} disabled={busy}>Enable push</Button>
          )}
          {enabled ? <Button variant="outline" onClick={sendTest} disabled={busy}>Send test notification</Button> : null}
          <Button variant="ghost" onClick={checkForUpdates}>Check service worker updates</Button>
        </div>
        <StatusMessage status={status} />
      </CardContent>
    </Card>
  );
}
