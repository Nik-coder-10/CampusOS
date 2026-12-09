export interface PdfValidationInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  bytes: Uint8Array;
}

export type ValidationResult =
  | {
      ok: true;
      fileName: string;
      originalBytes: number;
      sha256: string;
    }
  | { ok: false; reason: string };

export interface ProcessInput {
  /** Relative path inside the private storage root; never an arbitrary path. */
  relativePath: string;
}

export interface ProcessingOptions {
  /** JPEG quality for supported embedded images (0–100). Defaults to 60. */
  imageQuality?: number;
  optimizeImages?: boolean;
  /** Persist the optimized copy under this relative path. */
  optimizedRelativePath?: string;
}

export type ProcessingResult =
  | {
      ok: true;
      originalBytes: number;
      optimizedBytes: number;
      reductionPercent: number;
      imagesSeen: number;
      imagesOptimized: number;
    }
  | { ok: false; reason: string };

/** Replaceable processing backend (pdf-lib today, qpdf/Ghostscript later). */
export interface DocumentProcessor {
  readonly id: string;
  validate(input: PdfValidationInput): Promise<ValidationResult>;
  process(
    input: ProcessInput,
    options?: ProcessingOptions,
  ): Promise<ProcessingResult>;
}
