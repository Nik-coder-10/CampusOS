import { DocumentManager } from "@/components/forms/document-manager";
import { PageHeader } from "@/components/page-header";
import { getUserData } from "@/lib/data/views";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const { documents } = await getUserData();
  return (
    <div className="space-y-5">
      <PageHeader
        title="Documents"
        description="Validate PDFs, preserve originals and generate a separate optimized copy."
      />
      <DocumentManager documents={documents} />
    </div>
  );
}
