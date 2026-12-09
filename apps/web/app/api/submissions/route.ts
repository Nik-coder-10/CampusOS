import path from "node:path";
import { z } from "zod";
import { NextResponse } from "next/server";
import { getDataStore } from "@campusos/database";
import { createDocumentProcessor } from "@campusos/document-processing";
import {
  assertTransition,
  canTransition,
  erpConfirmationSchema,
  type SubmissionState,
} from "@campusos/shared-types";
import { getWriteUserId } from "@/lib/auth/session";
import { badRequest, notFound, serverError } from "@/lib/api";

export const dynamic = "force-dynamic";

function storageRoot(): string {
  return process.env.CAMPUSOS_STORAGE_DIR ?? path.join(process.cwd(), ".local-storage");
}

export async function GET() {
  try {
    const userId = await getWriteUserId();
    const [preparations, assignments, documents] = await Promise.all([
      getDataStore().listSubmissions(userId),
      getDataStore().listAssignments(userId),
      getDataStore().listDocuments(userId),
    ]);
    return NextResponse.json({
      preparations: preparations.map((preparation) => ({
        ...preparation,
        assignment: assignments.find((item) => item.id === preparation.assignmentId) ?? null,
        document: documents.find((item) => item.id === preparation.documentId) ?? null,
      })),
    });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request: Request) {
  const parsed = z.object({ assignmentId: z.string(), documentId: z.string() }).safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) return badRequest("Assignment and document are required");
  try {
    const userId = await getWriteUserId();
    const assignment = (await getDataStore().listAssignments(userId)).find(
      (item) => item.id === parsed.data.assignmentId,
    );
    const document = await getDataStore().getDocument(userId, parsed.data.documentId);
    if (!assignment || !document) return notFound();
    if (document.state === "failed") return badRequest("Document processing failed");

    const preparation = await getDataStore().createSubmission(userId, {
      assignmentId: assignment.id,
      documentId: document.id,
      state: "preparing",
      constraintsChecked: false,
    });
    await getDataStore().appendAudit(userId, "SUBMISSION_PREPARE", {
      preparationId: preparation.id,
      assignmentId: assignment.id,
    });
    return NextResponse.json({ preparation }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const id = typeof body === "object" && body !== null && "id" in body ? String(body.id) : "";
  const action = typeof body === "object" && body !== null && "action" in body ? String(body.action) : "";
  if (!id || !action) return badRequest("id and action are required");

  try {
    const userId = await getWriteUserId();
    const preparation = await getDataStore().getSubmission(userId, id);
    if (!preparation) return notFound();
    const assignment = (await getDataStore().listAssignments(userId)).find(
      (item) => item.id === preparation.assignmentId,
    );
    const document = await getDataStore().getDocument(userId, preparation.documentId);
    if (!assignment || !document) return notFound();

    if (action === "validate") {
      if (!canTransition(preparation.state, "validated")) return badRequest("Invalid state transition");
      if (document.originalBytes > assignment.maxFileSizeMb * 1024 * 1024) {
        return badRequest(`File exceeds the ${assignment.maxFileSizeMb} MB limit for this assignment`);
      }
      if (!assignment.allowedMimeTypes.includes(document.mimeType)) {
        return badRequest("File type is not permitted for this assignment");
      }
      assertTransition(preparation.state, "validated");
      const updated = await getDataStore().updateSubmission(userId, id, {
        state: "validated",
        constraintsChecked: true,
      });
      return NextResponse.json({ preparation: updated });
    }

    if (action === "compress") {
      if (!canTransition(preparation.state, "compressed")) return badRequest("Invalid state transition");
      if (!document.optimizedPath) {
        const processor = createDocumentProcessor(storageRoot());
        const result = await processor.process({ relativePath: document.originalPath });
        if (!result.ok) return badRequest(result.reason);
        await getDataStore().updateDocument(userId, document.id, {
          state: "processed",
          optimizedPath: `${path.posix.dirname(document.originalPath)}/${path.posix.basename(document.originalPath, ".pdf")}.optimized.pdf`,
          optimizedBytes: result.optimizedBytes,
        });
      }
      const updated = await getDataStore().updateSubmission(userId, id, { state: "compressed" });
      return NextResponse.json({ preparation: updated });
    }

    if (action === "ready") {
      if (!canTransition(preparation.state, "ready")) return badRequest("Invalid state transition");
      const updated = await getDataStore().updateSubmission(userId, id, { state: "ready" });
      return NextResponse.json({ preparation: updated });
    }

    if (action === "confirm") {
      if (!canTransition(preparation.state, "confirmed")) return badRequest("Invalid state transition");
      const receipt = erpConfirmationSchema.safeParse({
        confirmation: body.confirmation,
        submittedAt: body.submittedAt,
        note: body.note,
      });
      if (!receipt.success) return badRequest("Valid ERP confirmation and timestamp are required");
      const updated = await getDataStore().updateSubmission(
        userId,
        id,
        {
          state: "confirmed",
          erpConfirmation: receipt.data.confirmation,
          erpSubmittedAt: receipt.data.submittedAt,
          note: receipt.data.note ?? null,
        },
        "submitted",
      );
      await getDataStore().appendAudit(userId, "SUBMISSION_CONFIRM", {
        preparationId: id,
        assignmentId: assignment.id,
        hasReceipt: true,
      });
      return NextResponse.json({
        preparation: updated,
        note: "Receipt recorded as entered by the student. CampusOS did not submit to the ERP.",
      });
    }

    return badRequest("Unknown submission action");
  } catch (error) {
    return serverError(error);
  }
}
