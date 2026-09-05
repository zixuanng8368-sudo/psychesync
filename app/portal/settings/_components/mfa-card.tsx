import { ShieldCheck, ShieldOff } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import Badge from "@/components/badge";
import EnableMFADialog from "./enable-mfa-dialog";
import DisableMFADialog from "./disable-mfa-dialog";

export default async function MFACard() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.mfa.listFactors();

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 p-5 text-destructive bg-destructive/5 text-sm">
        Failed to load authentication factors: {error.message}
      </div>
    );
  }

  // Find the active/verified TOTP factor
  const verifiedFactor = data?.totp?.find((factor) => factor.status === "verified");
  const isMFAEnabled = Boolean(verifiedFactor);

  return (
    <div className="max-w-2xl rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4 mb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold tracking-tight">Two-Factor Authentication (2FA)</h2>
          <p className="text-xs text-muted-foreground">
            TOTP (Time-based One-Time Password) Authenticator
          </p>
        </div>

        {isMFAEnabled ? (
          <Badge variant="success">
            <ShieldCheck className="h-3.5 w-3.5" />
            Enabled
          </Badge>
        ) : (
          <Badge variant="destructive">
            <ShieldOff className="h-3.5 w-3.5" />
            Disabled
          </Badge>
        )}
      </div>

      {/* Description & Action */}
      <div className="space-y-5">
        <p className="text-sm text-muted-foreground leading-relaxed">
          {isMFAEnabled
            ? "Your account is secured with Two-Factor Authentication. You will be prompted to enter a 6-digit code from your authenticator app each time you sign in."
            : "Protect your account from unauthorized access by requiring a verification code from an authenticator app upon sign-in."}
        </p>

        {isMFAEnabled && verifiedFactor && (
          <div className="rounded-lg border bg-muted/30 p-3.5 text-xs text-muted-foreground flex items-center justify-between">
            <div>
              <span className="font-medium text-foreground">Active Device: </span>
              {verifiedFactor.friendly_name || "Authenticator App"}
            </div>
            <div>
              <span className="font-medium text-foreground">Added: </span>
              {new Date(verifiedFactor.created_at).toLocaleDateString()}
            </div>
          </div>
        )}

        <div className="pt-2 flex justify-end">
          {isMFAEnabled && verifiedFactor ? (
            <DisableMFADialog factorId={verifiedFactor.id} />
          ) : (
            <EnableMFADialog />
          )}
        </div>
      </div>
    </div>
  );
}