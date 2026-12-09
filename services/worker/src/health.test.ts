import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkRedisVersion, isSupportedRedisVersion, workerHealth } from "./health.ts";

describe("worker health", () => {
  it("requires Redis 6.2 or newer", () => {
    assert.equal(isSupportedRedisVersion("6.2.0"), true);
    assert.equal(isSupportedRedisVersion("7.0.5"), true);
    assert.equal(isSupportedRedisVersion("6.0.16"), false);
    assert.equal(isSupportedRedisVersion("3.0.504"), false);
    assert.equal(isSupportedRedisVersion(null), false);
  });

  it("records the Redis version during a development check", async () => {
    const version = await checkRedisVersion({
      async info() {
        return "redis_version:6.2.14\r\n";
      },
    });
    assert.equal(version, "6.2.14");
    assert.equal(workerHealth.redisVersion, "6.2.14");
  });
});
