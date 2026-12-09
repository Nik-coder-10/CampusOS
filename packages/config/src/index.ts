export type Environment = "development" | "staging" | "production";

export interface ConfigReport {
  environment: Environment;
  ok: boolean;
  missing: string[];
  invalid: string[];
  warnings: string[];
  /** Presence/allowed values only — never secret values. */
  safe: {
    appUrlConfigured: boolean;
    databaseConfigured: boolean;
    redisConfigured: boolean;
    supabaseConfigured: boolean;
    emailConfigured: boolean;
    pushConfigured: boolean;
    csrfConfigured: boolean;
    connectorMode: string;
  };
}

const DEPLOYED_ENVIRONMENTS: readonly Environment[] = ["staging", "production"];

export function getEnvironment(env: NodeJS.ProcessEnv = process.env): Environment {
  const value = (env.APP_ENV ?? env.NODE_ENV ?? "development").toLowerCase();
  if (value === "staging" || value === "production") return value;
  return "development";
}

function present(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Validates deployment configuration without returning or logging secret values.
 * Missing critical configuration makes the report invalid so callers fail safely.
 */
export function validateConfig(env: NodeJS.ProcessEnv = process.env): ConfigReport {
  const environment = getEnvironment(env);
  const deployed = DEPLOYED_ENVIRONMENTS.includes(environment);
  const missing: string[] = [];
  const invalid: string[] = [];
  const warnings: string[] = [];

  const required = (name: string, value: string | undefined) => {
    if (!present(value)) missing.push(name);
  };

  if (deployed) {
    required("DATABASE_URL", env.DATABASE_URL);
    required("REDIS_URL", env.REDIS_URL);
    required("CSRF_SECRET", env.CSRF_SECRET);
    required("APP_URL", env.APP_URL);
    required("SUPABASE_URL", env.SUPABASE_URL);
    required("SUPABASE_SERVICE_ROLE_KEY", env.SUPABASE_SERVICE_ROLE_KEY);
    required("SUPABASE_BUCKET", env.SUPABASE_BUCKET);
    required("RESEND_API_KEY", env.RESEND_API_KEY);
    required("EMAIL_FROM", env.EMAIL_FROM);
    required("NEXT_PUBLIC_VAPID_PUBLIC_KEY", env.NEXT_PUBLIC_VAPID_PUBLIC_KEY);
    required("VAPID_PRIVATE_KEY", env.VAPID_PRIVATE_KEY);
    required("VAPID_SUBJECT", env.VAPID_SUBJECT);
  } else {
    if (!present(env.DATABASE_URL)) warnings.push("Development JSON store in use; not for production data");
    if (!present(env.RESEND_API_KEY)) warnings.push("Console email provider in use; links are not delivered to a real inbox");
  }

  if (present(env.DATABASE_URL) && !/^postgres(?:ql)?:\/\//.test(env.DATABASE_URL!)) {
    invalid.push("DATABASE_URL");
  }
  if (present(env.REDIS_URL) && !/^rediss?:\/\//.test(env.REDIS_URL!)) {
    invalid.push("REDIS_URL");
  }
  if (present(env.CSRF_SECRET) && env.CSRF_SECRET!.trim().length < 32) {
    invalid.push("CSRF_SECRET");
  }
  if (present(env.APP_URL)) {
    try {
      const url = new URL(env.APP_URL!);
      if (environment === "production" && url.protocol !== "https:") invalid.push("APP_URL");
    } catch {
      invalid.push("APP_URL");
    }
  }
  if (present(env.SUPABASE_URL)) {
    try {
      if (new URL(env.SUPABASE_URL!).protocol !== "https:") invalid.push("SUPABASE_URL");
    } catch {
      invalid.push("SUPABASE_URL");
    }
  }
  if (present(env.VAPID_SUBJECT) && !env.VAPID_SUBJECT!.startsWith("mailto:")) {
    invalid.push("VAPID_SUBJECT");
  }
  if (present(env.ERP_CONNECTOR_MODE) && env.ERP_CONNECTOR_MODE !== "demo") {
    invalid.push("ERP_CONNECTOR_MODE");
    warnings.push("Live ERP mode is blocked until written authorization exists");
  }
  if (deployed && env.WORKER_ENABLED !== "true") {
    warnings.push("WORKER_ENABLED is not true on the web process (set it on the worker only)");
  }

  return {
    environment,
    ok: missing.length === 0 && invalid.length === 0,
    missing,
    invalid,
    warnings,
    safe: {
      appUrlConfigured: present(env.APP_URL),
      databaseConfigured: present(env.DATABASE_URL),
      redisConfigured: present(env.REDIS_URL),
      supabaseConfigured: present(env.SUPABASE_URL) && present(env.SUPABASE_SERVICE_ROLE_KEY),
      emailConfigured: present(env.RESEND_API_KEY) && present(env.EMAIL_FROM),
      pushConfigured:
        present(env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) && present(env.VAPID_PRIVATE_KEY),
      csrfConfigured: present(env.CSRF_SECRET),
      connectorMode: env.ERP_CONNECTOR_MODE ?? "demo",
    },
  };
}

export function assertConfig(env: NodeJS.ProcessEnv = process.env): ConfigReport {
  const report = validateConfig(env);
  if (!report.ok) {
    throw new Error(
      `Invalid ${report.environment} configuration. Missing: ${
        report.missing.join(", ") || "none"
      }; invalid: ${report.invalid.join(", ") || "none"}`,
    );
  }
  return report;
}

export function assertWorkerConfig(env: NodeJS.ProcessEnv = process.env): ConfigReport {
  const report = assertConfig(env);
  if (env.WORKER_ENABLED !== "true" || !present(env.REDIS_URL)) {
    throw new Error("Worker requires WORKER_ENABLED=true and REDIS_URL");
  }
  return report;
}
