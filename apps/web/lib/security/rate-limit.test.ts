import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkRateLimit } from "./rate-limit.ts";

describe("rate limiting", () => {
  it("allows up to the limit then blocks within the window", async () => {
    const key = `test-${Date.now()}-a`;
    const first = await checkRateLimit(key, 2, 60_000, 1000);
    const second = await checkRateLimit(key, 2, 60_000, 2000);
    const third = await checkRateLimit(key, 2, 60_000, 3000);
    assert.equal(first.allowed, true);
    assert.equal(second.allowed, true);
    assert.equal(third.allowed, false);
    assert.ok(third.retryAfterSeconds > 0);
  });

  it("resets after the window expires", async () => {
    const key = `test-${Date.now()}-b`;
    await checkRateLimit(key, 1, 1000, 1000);
    const afterWindow = await checkRateLimit(key, 1, 1000, 2500);
    assert.equal(afterWindow.allowed, true);
  });
});
