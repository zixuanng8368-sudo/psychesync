import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { NotificationCenterView } from "@/components/notifications/notification-center-view";
import { NotificationCenterSkeleton } from "@/components/notifications/notification-skeleton";

export const metadata = {
  title: "Notifications | Admin Portal",
};

export default async function AdminNotificationsPage() {
  const { userProfileId } = await requireRole(["ADMIN"]);

  return (
    <Suspense fallback={<NotificationCenterSkeleton />}>
      <NotificationCenterView userProfileId={userProfileId} role="ADMIN" />
    </Suspense>
  );
}
