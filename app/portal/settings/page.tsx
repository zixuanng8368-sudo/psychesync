import { Suspense } from "react";
import MFACard from "@/components/settings/mfa-card";
import PasswordCard from "@/components/settings/password-card";
import ProfileCard from "@/components/profile/profile-card";
import GoogleCard from "@/components/settings/google";

export default async function SettingPage() {
  return (
    <main className="px-6 w-full mx-auto min-h-[70vh] flex flex-col">
      <div className="flex flex-col mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
      </div>
      <Suspense fallback="Loading resources...">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <PasswordCard />
        <MFACard />
        <GoogleCard/>
        </div>
      </Suspense>
    </main>
  );
}
