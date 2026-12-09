import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SubmissionPreparation } from "../domain.ts";
import {
  assertErpConfirmation,
  assertTransition,
  canTransition,
  erpConfirmationSchema,
  isSubmittedToErp,
} from "./submission.ts";

function preparation(overrides: Partial<SubmissionPreparation> = {}): SubmissionPreparation {
  return {
    id: "sp1",
    userId: "u1",
    assignmentId: "a1",
    documentId: "d1",
    state: "ready",
    constraintsChecked: true,
    erpConfirmation: null,
    erpSubmittedAt: null,
    note: null,
    createdAt: "2026-12-09T00:00:00.000Z",
    updatedAt: "2026-12-09T00:00:00.000Z",
    ...overrides,
  };
}

describe("submission preparation", () => {
  it("allows only forward transitions", () => {
    assert.equal(canTransition("preparing", "validated"), true);
    assert.equal(canTransition("compressed", "ready"), true);
    assert.equal(canTransition("ready", "confirmed"), true);
    assert.equal(canTransition("confirmed", "ready"), false);
    assert.equal(canTransition("preparing", "confirmed"), false);
    assert.throws(() => assertTransition("ready", "preparing"), /Invalid submission state transition/);
  });

  it("never treats a local upload as an ERP submission", () => {
    assert.equal(isSubmittedToErp(preparation()), false);
    assert.equal(
      isSubmittedToErp(preparation({ state: "confirmed", erpConfirmation: "REF-123" })),
      false,
    );
    assert.equal(
      isSubmittedToErp(
        preparation({
          state: "confirmed",
          erpConfirmation: "REF-123",
          erpSubmittedAt: "2026-12-09T10:00:00.000Z",
        }),
      ),
      true,
    );
    assert.throws(() => assertErpConfirmation(preparation()), /no student-recorded ERP confirmation/);
  });

  it("validates student-entered receipts", () => {
    assert.equal(
      erpConfirmationSchema.safeParse({
        confirmation: "ERP-9981",
        submittedAt: "2026-12-09T10:00:00.000Z",
      }).success,
      true,
    );
    assert.equal(
      erpConfirmationSchema.safeParse({ confirmation: "", submittedAt: "not-a-date" }).success,
      false,
    );
  });
});
