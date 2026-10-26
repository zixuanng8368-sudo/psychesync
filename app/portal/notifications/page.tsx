import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { NotificationCenterView } from "@/components/notifications/notification-center-view";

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

function NotificationCenterSkeleton() {
  return (
    <div className="w-full flex flex-col p-6 gap-6 animate-pulse">
      <div className="h-10 w-64 bg-muted rounded" />
      <div className="h-9 w-full max-w-sm bg-muted rounded" />
      <div className="h-8 w-80 bg-muted rounded-full" />
      <div className="h-64 w-full bg-muted/40 rounded-xl" />
    </div>
  );
}
