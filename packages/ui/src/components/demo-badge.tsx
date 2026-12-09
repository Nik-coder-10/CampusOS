import { Badge } from "./badge";
import { cn } from "../lib/cn";

export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge
      variant="warning"
      title="Fictional sample data. No live ERP records are shown in this build."
      className={cn("uppercase tracking-wide", className)}
    >
      Demo data
    </Badge>
  );
}
