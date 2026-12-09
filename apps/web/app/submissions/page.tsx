import { SubmissionWorkflow } from "@/components/forms/submission-workflow";
import { PageHeader } from "@/components/page-header";
import { getUserData } from "@/lib/data/views";
import { getDataStore } from "@campusos/database";
import { requirePageUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function SubmissionsPage() {
  const userId = (await requirePageUser()).id;
  const [userData, preparations] = await Promise.all([
    getUserData(),
    getDataStore().listSubmissions(userId),
  ]);
  const joined = preparations.map((preparation) => ({
    ...preparation,
    assignment: userData.assignments.find((item) => item.id === preparation.assignmentId) ?? null,
    document: userData.documents.find((item) => item.id === preparation.documentId) ?? null,
  }));
  return (
    <div className="space-y-5">
      <PageHeader
        title="Submission preparation"
        description="Prepare documents locally, then submit manually through the official JECRC ERP. CampusOS never submits for you."
      />
      <SubmissionWorkflow
        assignments={userData.assignments}
        documents={userData.documents}
        preparations={joined}
      />
    </div>
  );
}
