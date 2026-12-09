import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MockEmailProvider } from "./email.ts";

describe("email delivery abstraction", () => {
  it("brands verification and reset messages without logging tokens", async () => {
    const logs: string[] = [];
    const originalInfo = console.info;
    console.info = (line: string) => logs.push(line);
    const provider = new MockEmailProvider();
    try {
      await provider.sendVerification("student@example.edu", "verify-token-123");
      await provider.sendPasswordReset("student@example.edu", "reset-token-123");
    } finally {
      console.info = originalInfo;
    }
    assert.equal(provider.messages.length, 2);
    assert.match(provider.messages[0]!.html, /CampusOS/);
    assert.match(provider.messages[0]!.html, /verify-token-123/);
    assert.match(provider.messages[1]!.html, /expires in 1 hour/);
    assert.equal(logs.join("\n").includes("verify-token-123"), false);
  });
});
