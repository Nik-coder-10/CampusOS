import { Badge } from "./badge";

export type SourceLabel = "demo" | "manual" | "imported" | "erp-live";

const CONFIG: Record<SourceLabel, { label: string; variant: "warning" | "accent" | "default" | "success" }> = {
  demo: { label: "Demo data", variant: "warning" },
  manual: { label: "Manual", variant: "accent" },
  imported: { label: "Imported", variant: "default" },
  "erp-live": { label: "Verified ERP", variant: "success" },
};

export function SourceBadge({ source }: { source: string }) {
  const config = CONFIG[source as SourceLabel] ?? CONFIG.demo;
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
