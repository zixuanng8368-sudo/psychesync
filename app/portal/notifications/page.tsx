import { requireRole } from "@/lib/auth";
import { NotificationCenterView } from "@/components/notifications/notification-center-view";

export const metadata = {
  title: "Notifications | Client Portal",
};

export default async function PortalNotificationsPage() {
  const { userProfileId } = await requireRole(["CLIENT"]);

  return <NotificationCenterView userProfileId={userProfileId} role="CLIENT" />;
}
