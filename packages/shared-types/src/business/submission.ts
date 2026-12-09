import { z } from "zod";
import type { SubmissionPreparation, SubmissionState } from "../domain.ts";

const ALLOWED_TRANSITIONS: Record<SubmissionState, readonly SubmissionState[]> = {
  preparing: ["validated", "compressed", "ready"],
  validated: ["compressed", "ready"],
  compressed: ["ready"],
  ready: ["confirmed"],
  confirmed: [],
};

export function canTransition(from: SubmissionState, to: SubmissionState): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertTransition(from: SubmissionState, to: SubmissionState): void {
  if (!canTransition(from, to)) {
    throw new Error(`Invalid submission state transition: ${from} → ${to}`);
  }
}

export function isSubmittedToErp(preparation: SubmissionPreparation): boolean {
  return Boolean(
    preparation.state === "confirmed" &&
      preparation.erpConfirmation &&
      preparation.erpSubmittedAt,
  );
}

/**
 * A receipt is supplied by the student after they submit through the official
 * ERP. CampusOS never invents or infers one from a local upload.
 */
export const erpConfirmationSchema = z.object({
  confirmation: z.string().min(3).max(200),
  submittedAt: z.string().refine((value) => !Number.isNaN(new Date(value).getTime()), {
    message: "submittedAt must be a valid ISO timestamp",
  }),
  note: z.string().max(1000).optional(),
});
export type ErpConfirmationInput = z.infer<typeof erpConfirmationSchema>;

export function assertErpConfirmation(preparation: SubmissionPreparation): void {
  if (!isSubmittedToErp(preparation)) {
    throw new Error(
      "This preparation has no student-recorded ERP confirmation. Do not present it as submitted to JECRC.",
    );
  }
}
