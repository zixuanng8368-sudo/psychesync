import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { NotificationCenterView } from "@/components/notifications/notification-center-view";
import { NotificationCenterSkeleton } from "@/components/notifications/notification-skeleton";

export const metadata = {
  title: "Notifications | Practitioner Dashboard",
};

export default async function DashboardNotificationsPage() {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);

  return (
    <Suspense fallback={<NotificationCenterSkeleton />}>
      <NotificationCenterView userProfileId={userProfileId} role="PRACTITIONER" />
    </Suspense>
  );
}
