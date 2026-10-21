// components/google-card.tsx
import { createClient } from "@/lib/supabase/server";
import { ManageGoogleButton } from "./google-button";


export default async function GoogleCard() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUserIdentities();

  const identities = data?.identities ?? [];
  const googleIdentity = identities.find((id) => id.provider === "google");
  const isLinked = Boolean(googleIdentity);

  // Prevent users from unlinking their only authentication method
  const canUnlink = identities.length > 1;

  const email = googleIdentity?.identity_data?.email as string | undefined;

  return (
    <div className="max-w-xl rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="mb-4 border-b pb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold tracking-tight">Manage Google</h2>
          <p className="text-xs text-muted-foreground">
            Link your Google account to log in quickly and securely using single sign-on.
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                isLinked ? "bg-emerald-500" : "bg-zinc-300"
              }`}
            />
            <span className="text-sm font-medium">
              {isLinked ? "Connected" : "Not connected"}
            </span>
          </div>
          {isLinked && email && (
            <p className="text-xs text-muted-foreground">{email}</p>
          )}
        </div>

        <ManageGoogleButton
          googleIdentity={googleIdentity}
          canUnlink={canUnlink}
        />
      </div>

      {!canUnlink && isLinked && (
        <p className="mt-3 text-[11px] text-amber-600">
          Google is your only sign-in method. Set up a password or another provider before disconnecting.
        </p>
      )}
    </div>
  );
}