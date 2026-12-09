import jpeg from "jpeg-js";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { readStoredFile, writeOptimizedFile, writeStoredFile } from "./../file-store.ts";
import { hasPdfSignature, validatePdfUpload } from "./../pdf-validation.ts";
import type {
  DocumentProcessor,
  PdfValidationInput,
  ProcessingOptions,
  ProcessingResult,
  ValidationResult,
} from "./../types.ts";

interface ImageStats {
  seen: number;
  optimized: number;
}

/** Re-encodes simple RGB/JPEG images; unsupported color spaces are left alone. */
async function optimizeJpegImages(document: PDFDocument, quality: number): Promise<ImageStats> {
  const stats: ImageStats = { seen: 0, optimized: 0 };
  for (const [, object] of document.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream)) continue;
    const subtype = String(object.dict.get(PDFName.of("Subtype")));
    const filter = String(object.dict.get(PDFName.of("Filter")));
    if (subtype !== "/Image" || filter !== "/DCTDecode") continue;
    stats.seen += 1;

    const bits = String(object.dict.get(PDFName.of("BitsPerComponent")));
    const colorSpace = String(object.dict.get(PDFName.of("ColorSpace")));
    if (
      bits !== "8" ||
      colorSpace !== "/DeviceRGB" ||
      object.dict.get(PDFName.of("SMask")) ||
      object.dict.get(PDFName.of("DecodeParms"))
    ) {
      continue;
    }

    try {
      const decoded = jpeg.decode(Buffer.from(object.contents), { useTArray: true });
      const encoded = jpeg.encode(
        { data: decoded.data, width: decoded.width, height: decoded.height },
        quality,
      ).data;
      if (encoded.length < object.contents.length) {
        (object as { contents: Uint8Array }).contents = encoded;
        stats.optimized += 1;
      }
    } catch {
      // A malformed embedded image must not destroy the rest of the document.
    }
  }
  return stats;
}

/**
 * Built-in provider. Never mutates the uploaded original; every optimized copy
 * is written to a separate path.
 */
export class PdfLibDocumentProcessor implements DocumentProcessor {
  readonly id = "pdf-lib-v1";

  private readonly storageRoot: string;

  constructor(storageRoot: string) {
    this.storageRoot = storageRoot;
  }

  async validate(input: PdfValidationInput): Promise<ValidationResult> {
    return validatePdfUpload(input);
  }

  async process(
    input: { relativePath: string },
    options: ProcessingOptions = {},
  ): Promise<ProcessingResult> {
    let original: Buffer;
    try {
      original = await readStoredFile(this.storageRoot, input.relativePath);
    } catch {
      return { ok: false, reason: "Stored original could not be read" };
    }
    if (!hasPdfSignature(original)) {
      return { ok: false, reason: "Stored file is not a PDF" };
    }

    let document: PDFDocument;
    try {
      document = await PDFDocument.load(original, { ignoreEncryption: false });
    } catch {
      return { ok: false, reason: "Corrupted or password-protected PDF" };
    }

    const quality = Math.min(100, Math.max(1, options.imageQuality ?? 60));
    const images = options.optimizeImages === false
      ? { seen: 0, optimized: 0 }
      : await optimizeJpegImages(document, quality);

    let optimized: Uint8Array;
    try {
      optimized = await document.save({ useObjectStreams: true });
    } catch {
      return { ok: false, reason: "Corrupted PDF: could not be saved" };
    }

    try {
      if (options.optimizedRelativePath) {
        await writeStoredFile(
          this.storageRoot,
          options.optimizedRelativePath,
          optimized,
        );
      } else {
        await writeOptimizedFile(this.storageRoot, input.relativePath, optimized);
      }
    } catch {
      return { ok: false, reason: "Optimized copy could not be stored safely" };
    }

    const originalBytes = original.length;
    const optimizedBytes = optimized.length;
    const reductionPercent = Math.max(
      0,
      Math.round((1 - optimizedBytes / originalBytes) * 1000) / 10,
    );

    return {
      ok: true,
      originalBytes,
      optimizedBytes,
      reductionPercent,
      imagesSeen: images.seen,
      imagesOptimized: images.optimized,
    };
  }
}
