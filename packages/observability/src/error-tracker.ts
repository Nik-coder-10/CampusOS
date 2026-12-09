import { redactSensitive } from "@campusos/shared-types";

export interface ErrorTracker {
  capture(error: unknown, context: Record<string, unknown>): Promise<void>;
}

/** Default tracker: structured log only. No external service is contacted. */
export class ConsoleErrorTracker implements ErrorTracker {
  async capture(error: unknown, context: Record<string, unknown>): Promise<void> {
    const safe = redactSensitive(context) as Record<string, unknown>;
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "error",
        event: "exception",
        message: error instanceof Error ? error.message : "unknown error",
        ...safe,
      }),
    );
  }
}

/**
 * Optional generic webhook tracker. The URL is server-only configuration;
 * the payload is redacted before transmission.
 */
export class WebhookErrorTracker implements ErrorTracker {
  private readonly url: string;

  constructor(url: string) {
    this.url = url;
  }

  async capture(error: unknown, context: Record<string, unknown>): Promise<void> {
    const safe = redactSensitive(context) as Record<string, unknown>;
    await fetch(this.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: error instanceof Error ? error.message : "unknown error",
        ...safe,
      }),
    });
  }
}

export function getErrorTracker(): ErrorTracker {
  const url = process.env.ERROR_TRACKER_WEBHOOK;
  if (url) return new WebhookErrorTracker(url);
  return new ConsoleErrorTracker();
}
