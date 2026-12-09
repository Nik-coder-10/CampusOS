import Link from "next/link";
import { ArrowRight, RefreshCcw } from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@campusos/ui";
import { formatDate } from "@/lib/format";
import type { SyncStatus } from "@campusos/shared-types";

const DOT: Record<SyncStatus["state"], string> = {
  demo: "bg-warning",
  idle: "bg-muted-foreground",
  syncing: "bg-accent",
  success: "bg-success",
  error: "bg-destructive",
};

export function SyncStatusCard({
  sync,
  connectorName,
  limitations,
  generatedAt,
}: {
  sync: SyncStatus;
  connectorName: string;
  limitations: readonly string[];
  generatedAt: string;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle>Synchronization</CardTitle>
          <CardDescription>Integration health</CardDescription>
        </div>
        <Badge variant="warning" className="capitalize">
          {sync.state}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-start gap-2.5 rounded-lg bg-muted/60 p-3">
          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[sync.state]}`} />
          <div>
            <p className="text-xs font-medium">{sync.message}</p>
            <p className="mt-1 font-mono text-[10px] text-muted-foreground">{connectorName}</p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <dt className="text-muted-foreground">Last sync</dt>
            <dd className="mt-0.5 font-medium">{sync.lastSyncedAt ? formatDate(sync.lastSyncedAt) : "Never"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Next sync</dt>
            <dd className="mt-0.5 font-medium">{sync.nextSyncedAt ? formatDate(sync.nextSyncedAt) : "Not scheduled"}</dd>
          </div>
        </dl>
        <div className="border-t border-border pt-3">
          <p className="flex items-center gap-1.5 text-[11px] font-medium">
            <RefreshCcw className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
            Why live sync is off
          </p>
          <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">
            {limitations.slice(0, 2).map((limitation) => (
              <li key={limitation} className="flex gap-1.5">
                <span className="text-accent">·</span>
                <span>{limitation}</span>
              </li>
            ))}
          </ul>
          <Link
            href="/settings"
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            Integration details <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
        <p className="text-[10px] text-muted-foreground">Snapshot: {formatDate(generatedAt)}</p>
      </CardContent>
    </Card>
  );
}
