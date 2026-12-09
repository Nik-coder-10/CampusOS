import { Check, LockKeyhole, ShieldCheck, X } from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Separator } from "@campusos/ui";
import { getErpConnector, resolveConnectorMode, type ErpConnector } from "@campusos/erp-connectors";
import { PageHeader } from "@/components/page-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogoutButton } from "@/components/forms/logout-button";
import { AccountActions } from "@/components/forms/account-actions";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  let mode = "unavailable";
  try {
    mode = resolveConnectorMode();
  } catch {
    mode = "blocked (configuration error)";
  }

  let connector: ErpConnector | null = null;
  try {
    connector = getErpConnector();
  } catch {
    connector = null;
  }

  const capabilities = connector?.getCapabilities();
  const limitations = connector?.getLimitations() ?? [
    "No connector could be initialized. Check ERP_CONNECTOR_MODE.",
  ];

  const environment = [
    { name: "DATABASE_URL", configured: Boolean(process.env.DATABASE_URL) },
    { name: "REDIS_URL", configured: Boolean(process.env.REDIS_URL) },
    { name: "ERP_CLIENT_SECRET_REF", configured: Boolean(process.env.ERP_CLIENT_SECRET_REF) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        description="Integration status, capabilities and security posture. Secret values are never displayed."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>ERP connector</CardTitle>
            <CardDescription>Adapter selected for this deployment</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/60 p-3">
              <div>
                <p className="text-sm font-medium">{connector?.displayName ?? "No connector"}</p>
                <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                  mode: {mode}
                </p>
              </div>
              <Badge variant={connector?.mode === "demo" ? "warning" : "danger"}>
                {connector?.mode ?? "none"}
              </Badge>
            </div>

            {capabilities ? (
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(capabilities).map(([name, enabled]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-xs"
                  >
                    <span className="capitalize text-muted-foreground">{name}</span>
                    {enabled ? (
                      <Check className="h-3.5 w-3.5 text-success" aria-label="Available" />
                    ) : (
                      <X className="h-3.5 w-3.5 text-destructive" aria-label="Unavailable" />
                    )}
                  </div>
                ))}
              </div>
            ) : null}

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Integration limitations
              </p>
              <ul className="mt-2 space-y-2">
                {limitations.map((item) => (
                  <li key={item} className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
                    <span className="text-accent">·</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Light, dark, or follow your system</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between rounded-lg bg-muted/60 p-3">
              <span className="text-sm">Color theme</span>
              <ThemeToggle />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Security status</CardTitle>
              <CardDescription>Only presence is reported, never values</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {environment.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2 font-mono text-[11px]"
                >
                  <span>{item.name}</span>
                  <span className={item.configured ? "text-success" : "text-muted-foreground"}>
                    {item.configured ? "configured" : "not set"}
                  </span>
                </div>
              ))}
              <Separator className="my-3" />
              <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ERP passwords, cookies and tokens are never requested, stored or logged. Live mode is
                blocked until an authorized integration is available.
              </p>
              <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Detailed decisions are documented in <code className="font-mono">docs/</code>.
              </p>
            </CardContent>
          </Card>

          <AccountActions />

          <Card>
            <CardHeader>
              <CardTitle>Session</CardTitle>
              <CardDescription>Revoke this session or every device</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <LogoutButton />
              <LogoutButton all />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
