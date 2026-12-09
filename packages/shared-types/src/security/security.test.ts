import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createAuditEvent, redactSensitive } from "./audit.ts";
import { validateFileMetadata } from "./file-upload.ts";

describe("audit redaction", () => {
  it("removes sensitive keys at any depth", () => {
    const result = redactSensitive({
      username: "student@example.edu",
      password: "hunter2",
      nested: [{ accessToken: "abc", safe: 1 }],
    }) as { username: string; password: string; nested: Array<Record<string, unknown>> };

    assert.equal(result.username, "student@example.edu");
    assert.equal(result.password, "[REDACTED]");
    assert.equal(result.nested[0]?.accessToken, "[REDACTED]");
    assert.equal(result.nested[0]?.safe, 1);
  });

  it("never keeps credentials in an audit event", () => {
    const event = createAuditEvent({
      action: "FILE_VALIDATE",
      actorId: null,
      metadata: { fileName: "report.pdf", erpPassword: "secret" },
    });
    assert.equal(JSON.stringify(event).includes("secret"), false);
    assert.equal(event.metadata.erpPassword, "[REDACTED]");
  });
});

describe("file metadata validation", () => {
  const valid = {
    fileName: "assignment-01.pdf",
    mimeType: "application/pdf",
    sizeBytes: 1024,
  };

  it("accepts allowed metadata", () => {
    assert.deepEqual(validateFileMetadata(valid), { ok: true });
  });

  it("rejects disallowed extension, mime type and oversized files", () => {
    assert.equal(validateFileMetadata({ ...valid, fileName: "payload.exe" }).ok, false);
    assert.equal(
      validateFileMetadata({ ...valid, mimeType: "application/x-msdownload" }).ok,
      false,
    );
    assert.equal(validateFileMetadata({ ...valid, sizeBytes: 11 * 1024 * 1024 }).ok, false);
  });
});
