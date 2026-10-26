import { requireRole } from "@/lib/auth";
import { NotificationCenterView } from "@/components/notifications/notification-center-view";

export const metadata = {
  title: "Notifications | Practitioner Dashboard",
};

export default async function DashboardNotificationsPage() {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);

  return <NotificationCenterView userProfileId={userProfileId} role="PRACTITIONER" />;
}
