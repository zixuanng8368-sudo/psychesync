import { requireRole } from "@/lib/auth";
import { NotificationCenterView } from "@/components/notifications/notification-center-view";

export const metadata = {
  title: "Notifications | Admin Portal",
};

export default async function AdminNotificationsPage() {
  const { userProfileId } = await requireRole(["ADMIN"]);

  return <NotificationCenterView userProfileId={userProfileId} role="ADMIN" />;
}
