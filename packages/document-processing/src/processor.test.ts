import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import jpeg from "jpeg-js";
import { PDFDocument } from "pdf-lib";
import { createDocumentProcessor } from "./index.ts";
import { readStoredFile, storeUpload } from "./file-store.ts";

let root: string;

before(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "campusos-docs-"));
});

after(async () => {
  await rm(root, { recursive: true, force: true });
});

async function makePdf(): Promise<Uint8Array> {
  const width = 300;
  const height = 300;
  const data = Buffer.alloc(width * height * 4);
  for (let index = 0; index < width * height; index += 1) {
    data[index * 4] = Math.floor(Math.random() * 256);
    data[index * 4 + 1] = Math.floor(Math.random() * 256);
    data[index * 4 + 2] = Math.floor(Math.random() * 256);
    data[index * 4 + 3] = 255;
  }
  const jpg = jpeg.encode({ data, width, height }, 95).data;
  const document = await PDFDocument.create();
  const image = await document.embedJpg(jpg);
  document.addPage().drawImage(image, { x: 0, y: 0, width, height });
  return document.save({ useObjectStreams: true });
}

describe("document processing engine", () => {
  it("preserves the original and writes a smaller optimized copy", async () => {
    const processor = createDocumentProcessor(root);
    const original = await makePdf();
    const stored = await storeUpload(root, "student-1", "assignment.pdf", original);
    const originalOnDisk = await readFile(stored.absolutePath);

    const result = await processor.process(
      { relativePath: stored.relativePath },
      { imageQuality: 35 },
    );
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.ok(result.optimizedBytes < result.originalBytes);
    assert.ok(result.reductionPercent > 0);
    assert.equal(result.imagesSeen, 1);
    assert.equal(result.imagesOptimized, 1);

    const unchanged = await readStoredFile(root, stored.relativePath);
    assert.deepEqual(unchanged, originalOnDisk);
    const optimizedRelative = path.posix.join(
      path.posix.dirname(stored.relativePath.replace(/\\/g, "/")),
      `${path.posix.basename(stored.relativePath, ".pdf")}.optimized.pdf`,
    );
    const optimized = await readFile(path.join(root, optimizedRelative));
    assert.ok(optimized.length > 0);
  });

  it("returns an error for corrupted documents", async () => {
    const processor = createDocumentProcessor(root);
    const stored = await storeUpload(
      root,
      "student-2",
      "broken.pdf",
      new TextEncoder().encode("%PDF-1.7\nnot really a pdf"),
    );
    const result = await processor.process({ relativePath: stored.relativePath });
    assert.equal(result.ok, false);
    if (!result.ok) assert.match(result.reason, /Corrupted|not a PDF/);
  });
});
