import { Suspense } from "react";
import MFACard from "@/components/settings/mfa-card";
import PasswordCard from "@/components/settings/password-card";
import ProfileCard from "@/components/profile/profile-card";
import AvailabilityCard from "@/components/settings/availability-card";
import PractitionerProfileCard from "@/components/settings/practitioner-profile-card";
import { SettingsGridSkeleton } from "@/components/settings/settings-skeleton";
import { requireRole } from "@/lib/auth";

export default async function SettingPage() {
  await requireRole(["PRACTITIONER"]);

  return (
    <main className="w-full flex flex-col p-6">
      <div className="flex flex-col mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage your practitioner profile, working hours, and account security.
        </p>
      </div>
      <Suspense fallback={<SettingsGridSkeleton role="PRACTITIONER" />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ProfileCard />
          <PractitionerProfileCard />
          <AvailabilityCard />
          <PasswordCard />
          <MFACard />
        </div>
      </Suspense>
    </main>
  );
}
