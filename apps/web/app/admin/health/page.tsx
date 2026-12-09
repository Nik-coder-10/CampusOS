import { redirect } from "next/navigation";
import { getDataStore } from "@campusos/database";
import { OpsHealth } from "@/components/forms/ops-health";
import { PageHeader } from "@/components/page-header";
import { requirePageUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminHealthPage() {
  const user = await requirePageUser();
  if (user.role !== "ADMIN") redirect("/");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operational health"
        description="Administrator-only view of deployment configuration and queue status. No secret values are shown."
      />
      <OpsHealth />
    </div>
  );
}
