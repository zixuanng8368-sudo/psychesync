import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { NotificationCenterView } from "@/components/notifications/notification-center-view";
import { NotificationCenterSkeleton } from "@/components/notifications/notification-skeleton";

export const metadata = {
  title: "Notifications | Client Portal",
};

export default async function PortalNotificationsPage() {
  const { userProfileId } = await requireRole(["CLIENT"]);

  return (
    <Suspense fallback={<NotificationCenterSkeleton />}>
      <NotificationCenterView userProfileId={userProfileId} role="CLIENT" />
    </Suspense>
  );
}
