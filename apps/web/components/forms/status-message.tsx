"use client";

import { CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@campusos/ui";

export interface FormStatus {
  type: "success" | "error";
  message: string;
}

export function StatusMessage({ status, className }: { status: FormStatus | null; className?: string }) {
  if (!status) return null;
  return (
    <div
      role="status"
      className={cn(
        "flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed",
        status.type === "success"
          ? "border-success/30 bg-success/[0.06] text-success"
          : "border-destructive/30 bg-destructive/[0.06] text-destructive",
        className,
      )}
    >
      {status.type === "success" ? (
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{status.message}</span>
    </div>
  );
}

export const inputClass =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring";
