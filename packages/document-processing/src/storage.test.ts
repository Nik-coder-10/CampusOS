import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { LocalObjectStorage } from "./storage.ts";

let root: string;

before(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "campusos-storage-"));
});

after(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("private object storage", () => {
  it("stores, reads and deletes only user-owned paths", async () => {
    const storage = new LocalObjectStorage(root);
    const target = "student-a/assignment.pdf";
    await storage.put("student-a", target, new Uint8Array([37, 80, 68, 70]));
    assert.deepEqual(await storage.get("student-a", target), new Uint8Array([37, 80, 68, 70]));
    assert.equal(await storage.get("student-a", "student-b/private.pdf"), null);
    await assert.rejects(() => storage.put("student-a", "student-b/private.pdf", new Uint8Array([1])), /not owned/);
    await storage.remove("student-a", target);
    assert.equal(await storage.get("student-a", target), null);
  });

  it("does not issue public URLs from the development provider", async () => {
    const storage = new LocalObjectStorage(root);
    await assert.rejects(() => storage.signedUrl("student-a", "student-a/a.pdf", 60), /signed URLs/);
  });
});
