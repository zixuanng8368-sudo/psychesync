import { Suspense } from "react";
import ProfileCard from "@/components/profile/profile-card";
import { ProfileCardSkeleton } from "@/components/settings/settings-skeleton";

export default function ProfilePage() {
  return (
    <main className="w-full flex flex-col p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your Profile</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your personal profile details and contact information.
          </p>
        </div>
      </div>
      <Suspense fallback={<ProfileCardSkeleton />}>
        <ProfileCard />
      </Suspense>
    </main>
  );
}
