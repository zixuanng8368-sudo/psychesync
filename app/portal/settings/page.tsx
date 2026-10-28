import { Suspense } from "react";
import MFACard from "@/components/settings/mfa-card";
import PasswordCard from "@/components/settings/password-card";
import GoogleCard from "@/components/settings/google";
import { SettingsGridSkeleton } from "@/components/settings/settings-skeleton";

export default async function SettingPage() {
  return (
    <main className="w-full flex flex-col p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your account security, password, and two-factor authentication.
          </p>
        </div>
      </div>
      <Suspense fallback={<SettingsGridSkeleton role="CLIENT" />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <PasswordCard />
          <MFACard />
          <GoogleCard />
        </div>
      </Suspense>
    </main>
  );
}
