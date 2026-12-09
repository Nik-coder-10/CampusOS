"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button, Card, CardContent } from "@campusos/ui";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log a stable message only: error objects may contain sensitive context.
    console.error("[campusos] render failed", error.message);
  }, [error]);

  return (
    <Card className="mx-auto max-w-lg">
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 className="text-lg font-semibold">Something went wrong</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          This view could not be rendered. In demo mode no ERP request was made. Try again, or check
          the integration configuration in Settings.
        </p>
        <Button onClick={reset} className="mt-2">
          Try again
        </Button>
      </CardContent>
    </Card>
  );
}
