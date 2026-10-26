import {
  AlertCircle,
  Phone,
  ShieldAlert,
  ShieldCheck,
  User,
} from "lucide-react";

interface ClientDemographicsCardProps {
  profile?: {
    id?: string;
    nric_id?: string | null;
    gender?: string | null;
    marital_status?: string | null;
    race?: string | null;
    religion?: string | null;
    emergency_name?: string | null;
    emergency_contact?: string | null;
    emergency_relationship?: string | null;
    date_of_birth?: string | null;
  } | null;
}

export default function ClientDemographicsCard({
  profile,
}: Readonly<ClientDemographicsCardProps>) {
  const hasEmergency =
    Boolean(profile?.emergency_name?.trim()) &&
    Boolean(profile?.emergency_contact?.trim());

  return (
    <div className="space-y-4">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
        <User className="h-4 w-4" />
        <span>Demographic & Emergency Info</span>
      </h2>

      {/* Emergency Contact Safety Card */}
      <div
        className={`rounded-xl border p-5 space-y-3 text-xs ${
          hasEmergency
            ? "border-border bg-card"
            : "border-amber-500/30 bg-amber-500/5"
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
            {hasEmergency ? (
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            )}
            <span>Emergency Next-of-Kin</span>
          </span>
          <span
            className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[10px] font-semibold ${
              hasEmergency
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
            }`}
          >
            {hasEmergency ? "Verified Contact" : "Action Required"}
          </span>
        </div>

        {hasEmergency ? (
          <div className="space-y-1.5 text-muted-foreground">
            <p className="font-medium text-foreground text-sm">
              {profile?.emergency_name}
            </p>
            {profile?.emergency_relationship && (
              <p className="text-xs">
                Relationship:{" "}
                <span className="font-medium text-foreground">
                  {profile.emergency_relationship}
                </span>
              </p>
            )}
            {profile?.emergency_contact && (
              <p className="flex items-center gap-1.5 text-xs">
                <Phone className="h-3.5 w-3.5 text-primary" />
                <span className="font-medium text-foreground">
                  {profile.emergency_contact}
                </span>
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-amber-800 dark:text-amber-300">
              No emergency contact is registered on this client&apos;s profile.
            </p>
            <p className="text-[11px] text-muted-foreground">
              Please request emergency next-of-kin details during the next consultation for clinical crisis protocols.
            </p>
          </div>
        )}
      </div>

      {/* General Demographics */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4 text-xs shadow-xs">
        <span className="font-semibold text-foreground block text-xs">
          General Attributes
        </span>
        <div className="grid grid-cols-2 gap-3 text-muted-foreground">
          <div>
            <span className="block text-[10px] uppercase font-semibold text-muted-foreground/80">
              Gender
            </span>
            <span className="font-medium text-foreground">
              {profile?.gender || "Not specified"}
            </span>
          </div>

          <div>
            <span className="block text-[10px] uppercase font-semibold text-muted-foreground/80">
              Marital Status
            </span>
            <span className="font-medium text-foreground">
              {profile?.marital_status || "Not specified"}
            </span>
          </div>

          <div>
            <span className="block text-[10px] uppercase font-semibold text-muted-foreground/80">
              Race / Ethnicity
            </span>
            <span className="font-medium text-foreground">
              {profile?.race || "Not specified"}
            </span>
          </div>

          <div>
            <span className="block text-[10px] uppercase font-semibold text-muted-foreground/80">
              Religion
            </span>
            <span className="font-medium text-foreground">
              {profile?.religion || "Not specified"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
