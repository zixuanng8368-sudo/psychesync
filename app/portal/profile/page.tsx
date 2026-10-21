import ProfileCard from "@/components/profile/profile-card";
import { Suspense } from "react";

export default function ProfilePage() {
  return (
    <main className="px-6 w-full mx-auto min-h-[70vh] flex flex-col">
      <div className="flex flex-col mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Your Profile</h1>
      </div>
      <Suspense fallback="Loading profile...">
        <ProfileCard/>
      </Suspense>
    </main>
  );
}
