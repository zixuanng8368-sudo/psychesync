import { getCurrentUserProfile1 } from "@/data-access/profile";
import ProfileForm from "./profile-form";

export default async function ProfileCard() {
  const user = await getCurrentUserProfile1(
    "first_name",
    "middle_name",
    "last_name",
    "image",
  );

  return (
    <div className="max-w-xl rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
      {/* Header */}
      <div className="mb-4 border-b pb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold tracking-tight">
            Profile Information
          </h2>

          <p className="text-xs text-muted-foreground">
            Manage your personal information
          </p>
        </div>
      </div>

      {/* Description & Form */}
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-muted-foreground">
          View and update your personal information, including your name,
          profile picture, and contact details.
        </p>

        <ProfileForm
          first_name={user.first_name}
          middle_name={user.middle_name}
          last_name={user.last_name}
          image={user.image}
        />
      </div>
    </div>
  );
}