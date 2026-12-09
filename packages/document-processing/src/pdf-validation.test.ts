import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hasPdfSignature, validatePdfUpload } from "./pdf-validation.ts";
import { resolveSafePath } from "./file-store.ts";

const bytes = new TextEncoder().encode("%PDF-1.7\ntest\n");

function input(overrides: Partial<Parameters<typeof validatePdfUpload>[0]> = {}) {
  return {
    fileName: "assignment.pdf",
    mimeType: "application/pdf",
    sizeBytes: bytes.length,
    bytes,
    ...overrides,
  };
}

describe("PDF upload validation", () => {
  it("recognises the PDF signature", () => {
    assert.equal(hasPdfSignature(bytes), true);
    assert.equal(hasPdfSignature(new TextEncoder().encode("MZ\x90\0")), false);
  });

  it("accepts a genuine PDF and hashes it", () => {
    const result = validatePdfUpload(input());
    assert.equal(result.ok, true);
    if (result.ok) assert.match(result.sha256, /^[a-f0-9]{64}$/);
  });

  it("rejects non-PDF extension, MIME, size mismatch and bad magic bytes", () => {
    assert.match(
      validatePdfUpload(input({ fileName: "payload.exe" })).ok === false
        ? (validatePdfUpload(input({ fileName: "payload.exe" })) as { reason: string }).reason
        : "",
      /Only PDF/,
    );
    assert.equal(validatePdfUpload(input({ mimeType: "text/plain" })).ok, false);
    assert.equal(validatePdfUpload(input({ sizeBytes: 10 * 1024 * 1024 + 1 })).ok, false);
    assert.equal(validatePdfUpload(input({ bytes: new Uint8Array([1, 2, 3]), sizeBytes: 3 })).ok, false);
  });

  it("blocks path traversal in names and storage paths", () => {
    assert.equal(validatePdfUpload(input({ fileName: "../secret.pdf" })).ok, false);
    assert.throws(() => resolveSafePath("C:/data", "../secret.pdf"), /path traversal/);
  });
});
