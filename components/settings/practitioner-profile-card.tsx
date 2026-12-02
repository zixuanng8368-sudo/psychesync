import { getMyPractitionerProfile } from "@/data-access/practitioner";
import PractitionerProfileForm from "./practitioner-profile-form";

export default async function PractitionerProfileCard() {
  const profile = await getMyPractitionerProfile();

  return (
    <div className="max-w-xl rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="mb-4 border-b pb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold tracking-tight">
            Clinical Credentials &amp; Bio
          </h2>
          <p className="text-xs text-muted-foreground">
            Manage your professional qualifications, specialization, and bio
          </p>
        </div>
      </div>

      <PractitionerProfileForm
        qualification={profile.qualification}
        specialization={profile.specialization}
        license_number={profile.license_number}
        bio={profile.bio}
      />
    </div>
  );
}
