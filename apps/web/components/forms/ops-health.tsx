"use client";

import { useEffect, useState } from "react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@campusos/ui";
import { StatusMessage, type FormStatus } from "./status-message";
import { apiFetch } from "@/lib/client/api";

interface HealthView {
  environment: string;
  ok: boolean;
  missing: string[];
  invalid: string[];
  warnings: string[];
  configuration: Record<string, unknown>;
  queue: unknown;
  timestamp: string;
}

export function OpsHealth() {
  const [data, setData] = useState<HealthView | null>(null);
  const [status, setStatus] = useState<FormStatus | null>(null);

  async function load() {
    try {
      const response = await apiFetch("/api/admin/health");
      const body = (await response.json()) as HealthView & { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Health check failed");
      setData(body);
      setStatus(null);
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Health check failed" });
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="space-y-4">
      <Button onClick={load}>Refresh</Button>
      <StatusMessage status={status} />
      {data ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Environment</CardTitle><CardDescription>{data.environment}</CardDescription></CardHeader>
            <CardContent className="space-y-2 text-xs">
              <p>Configuration: <strong className={data.ok ? "text-success" : "text-destructive"}>{data.ok ? "valid" : "invalid"}</strong></p>
              <p>Missing: {data.missing.join(", ") || "none"}</p>
              <p>Invalid: {data.invalid.join(", ") || "none"}</p>
              <p>Warnings: {data.warnings.join("; ") || "none"}</p>
              <pre className="overflow-auto rounded-md bg-muted p-3 text-[10px]">{JSON.stringify(data.configuration, null, 2)}</pre>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Background jobs</CardTitle><CardDescription>BullMQ queue state</CardDescription></CardHeader>
            <CardContent>
              <pre className="overflow-auto rounded-md bg-muted p-3 text-[10px]">{JSON.stringify(data.queue, null, 2)}</pre>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
