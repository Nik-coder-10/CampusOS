import { PushSubscriptionCard } from "@/components/forms/push-subscription";
import { ReminderPreferencesForm } from "@/components/forms/reminder-preferences";
import { PageHeader } from "@/components/page-header";
import { getUserData } from "@/lib/data/views";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const { preferences, reminders, notifications } = await getUserData();
  return (
    <div className="space-y-5">
      <PageHeader
        title="Reminders & alerts"
        description="Deadline reminders at 7 days, 3 days, 24 hours and 1 hour, scheduled server-side in Asia/Kolkata."
      />
      <PushSubscriptionCard />
      <ReminderPreferencesForm
        preferences={preferences}
        reminders={reminders}
        notifications={notifications}
      />
    </div>
  );
}
