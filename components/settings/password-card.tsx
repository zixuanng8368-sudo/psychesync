import { createClient } from "@/lib/supabase/server";
import PasswordForm from "./password-form";

export default async function PasswordCard() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUserIdentities();
  const identities = data?.identities ?? [];
  const hasPassword = identities.some((id) => id.provider === "email");

  return (
    <div className="max-w-xl rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
      {/* Header */}
      <div className="mb-4 border-b pb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold tracking-tight">
            {hasPassword ? "Change Your Password" : "Set Account Password"}
          </h2>
          <p className="text-xs text-muted-foreground">
            Keep your account secure with a strong password
          </p>
        </div>
      </div>

      {/* Description & Form */}
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-muted-foreground">
          {hasPassword
            ? "Update your account password regularly to help protect your account from unauthorized access. You will need to provide your current password before setting a new one."
            : "You signed in using an external provider (such as Google) and do not have a password yet. Set a password below so you can also sign in with your email address."}
        </p>

        <div className="pt-2">
          <PasswordForm hasPassword={hasPassword} />
        </div>
      </div>
    </div>
  );
}
