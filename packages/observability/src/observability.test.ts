import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createLogger, newRequestId } from "./logger.ts";

describe("structured logging", () => {
  it("emits JSON and removes sensitive fields", () => {
    const lines: string[] = [];
    const original = console.info;
    console.info = (line: string) => lines.push(line);
    try {
      const logger = createLogger("test");
      logger.info("api_request", {
        requestId: "req-1",
        password: "secret",
        metadata: { resetToken: "abc", status: 200 },
      });
    } finally {
      console.info = original;
    }
    const parsed = JSON.parse(lines[0]!) as Record<string, unknown>;
    const serialized = JSON.stringify(parsed);
    assert.equal(parsed.event, "api_request");
    assert.equal(parsed.service, "test");
    assert.equal(serialized.includes("secret"), false);
    assert.equal(serialized.includes("abc"), false);
  });

  it("generates request ids", () => {
    assert.notEqual(newRequestId(), newRequestId());
  });
});
