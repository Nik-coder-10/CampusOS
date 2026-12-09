import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertConfig, getEnvironment, validateConfig } from "./index.ts";

const productionEnv: NodeJS.ProcessEnv = {
  APP_ENV: "production",
  NODE_ENV: "production",
  APP_URL: "https://campusos.example.edu",
  DATABASE_URL: "postgresql://user:pass@db:5432/campusos",
  REDIS_URL: "redis://redis:6379",
  CSRF_SECRET: "x".repeat(40),
  SUPABASE_URL: "https://project.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service-key",
  SUPABASE_BUCKET: "private-pdfs",
  RESEND_API_KEY: "re_test",
  EMAIL_FROM: "CampusOS <no-reply@example.edu>",
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: "public",
  VAPID_PRIVATE_KEY: "private",
  VAPID_SUBJECT: "mailto:admin@example.edu",
  WORKER_ENABLED: "true",
  ERP_CONNECTOR_MODE: "demo",
};

describe("deployment configuration", () => {
  it("accepts a complete production configuration without leaking values", () => {
    const report = validateConfig(productionEnv);
    assert.equal(report.ok, true);
    assert.deepEqual(report.missing, []);
    assert.equal(report.environment, "production");
    assert.equal(JSON.stringify(report).includes("service-key"), false);
    assert.equal(JSON.stringify(report).includes("re_test"), false);
  });

  it("fails safely when critical variables are missing or invalid", () => {
    const report = validateConfig({ ...productionEnv, DATABASE_URL: "", APP_URL: "http://insecure" });
    assert.equal(report.ok, false);
    assert.ok(report.missing.includes("DATABASE_URL"));
    assert.ok(report.invalid.includes("APP_URL"));
    assert.throws(() => assertConfig({ ...productionEnv, SUPABASE_URL: "" }), /SUPABASE_URL/);
  });

  it("rejects live ERP mode and short CSRF secrets", () => {
    const report = validateConfig({
      ...productionEnv,
      ERP_CONNECTOR_MODE: "live",
      CSRF_SECRET: "short",
    });
    assert.ok(report.invalid.includes("ERP_CONNECTOR_MODE"));
    assert.ok(report.invalid.includes("CSRF_SECRET"));
  });

  it("treats development as non-deployed with warnings", () => {
    assert.equal(getEnvironment({ NODE_ENV: "development" }), "development");
    const report = validateConfig({ NODE_ENV: "development" });
    assert.equal(report.ok, true);
    assert.ok(report.warnings.length > 0);
  });
});
