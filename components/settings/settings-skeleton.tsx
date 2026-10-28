import { Calendar, Clock, ShieldOff, Upload } from "lucide-react";
import Badge from "@/components/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Precision Skeleton for Profile Card
 * Matches `ProfileCard` (components/profile/profile-card.tsx) exactly.
 */
export function ProfileCardSkeleton() {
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

        <div className="flex flex-col gap-5 p-3 animate-pulse">
          {/* Profile Picture */}
          <div className="space-y-2">
            <span className="block text-sm font-medium">Profile Picture</span>
            <div className="flex items-center gap-4">
              <Skeleton className="h-20 w-20 rounded-full shrink-0" />
              <Button disabled variant="outline" size="sm" className="gap-2">
                <Upload className="h-4 w-4" />
                Upload Image
              </Button>
            </div>
          </div>

          {/* First Name */}
          <div className="space-y-2">
            <span className="block text-sm font-medium">First Name</span>
            <Skeleton className="h-9 w-full rounded-md" />
          </div>

          {/* Middle Name */}
          <div className="space-y-2">
            <span className="block text-sm font-medium">Middle Name</span>
            <Skeleton className="h-9 w-full rounded-md" />
          </div>

          {/* Last Name */}
          <div className="space-y-2">
            <span className="block text-sm font-medium">Last Name</span>
            <Skeleton className="h-9 w-full rounded-md" />
          </div>

          <div className="pt-2">
            <Button disabled className="w-fit">
              Update Profile
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Precision Skeleton for Availability Card
 * Matches `AvailabilityCard` (components/settings/availability-card.tsx) exactly.
 */
export function AvailabilityCardSkeleton() {
  return (
    <div className="max-w-xl rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md w-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4 mb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold tracking-tight">
              Working Hours & Availability
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Customize your weekly schedule and available consultation hours
          </p>
        </div>

        <Badge variant="outline">
          <Calendar className="h-3.5 w-3.5 mr-1" />
          Active Schedule
        </Badge>
      </div>

      {/* Description & Form */}
      <div className="space-y-5">
        <p className="text-sm text-muted-foreground leading-relaxed">
          Set your weekly recurring working hours. Clients booking appointments
          will only be offered time slots during your active availability.
        </p>

        <div className="space-y-3 pt-1 animate-pulse">
          {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day) => (
            <div
              key={day}
              className="flex items-center justify-between py-2 border-b border-border/40"
            >
              <span className="text-xs font-medium text-foreground">{day}</span>
              <div className="flex items-center gap-2">
                <Skeleton className="h-7 w-20 rounded-md" />
                <span className="text-xs text-muted-foreground">-</span>
                <Skeleton className="h-7 w-20 rounded-md" />
              </div>
            </div>
          ))}
          <div className="pt-2 flex justify-end">
            <Button disabled size="sm">
              Save Working Hours
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Precision Skeleton for Password Card
 * Matches `PasswordCard` (components/settings/password-card.tsx) exactly.
 */
export function PasswordCardSkeleton() {
  return (
    <div className="max-w-xl rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
      {/* Header */}
      <div className="mb-4 border-b pb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold tracking-tight">
            Change Your Password
          </h2>
          <p className="text-xs text-muted-foreground">
            Keep your account secure with a strong password
          </p>
        </div>
      </div>

      {/* Description & Form */}
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Update your account password regularly to help protect your account
          from unauthorized access. You will need to provide your current
          password before setting a new one.
        </p>

        <div className="flex flex-col gap-5 p-3 animate-pulse">
          <div className="space-y-2">
            <span className="block text-sm font-medium">Current Password</span>
            <Skeleton className="h-9 w-full rounded-md" />
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium">New Password</span>
            <Skeleton className="h-9 w-full rounded-md" />
          </div>

          <div className="pt-2">
            <Button disabled className="w-fit">
              Update Password
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Precision Skeleton for MFA Card
 * Matches `MFACard` (components/settings/mfa-card.tsx) exactly.
 */
export function MFACardSkeleton() {
  return (
    <div className="max-w-xl rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4 mb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold tracking-tight">
            Two-Factor Authentication (2FA)
          </h2>
          <p className="text-xs text-muted-foreground">
            TOTP (Time-based One-Time Password) Authenticator
          </p>
        </div>

        <Badge variant="destructive">
          <ShieldOff className="h-3.5 w-3.5 mr-1" />
          Disabled
        </Badge>
      </div>

      {/* Description & Action */}
      <div className="space-y-5">
        <p className="text-sm text-muted-foreground leading-relaxed">
          Protect your account from unauthorized access by requiring a
          verification code from an authenticator app upon sign-in.
        </p>

        <div className="pt-1">
          <Button disabled className="gap-2">
            Enable 2FA
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Precision Skeleton for Google Single Sign-On Card
 * Matches `GoogleCard` (components/settings/google.tsx) exactly.
 */
export function GoogleCardSkeleton() {
  return (
    <div className="max-w-xl rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="mb-4 border-b pb-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold tracking-tight">Manage Google</h2>
          <p className="text-xs text-muted-foreground">
            Link your Google account to log in quickly and securely using single
            sign-on.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-zinc-300" />
            <span className="text-sm font-medium">Not connected</span>
          </div>
        </div>

        <Button disabled variant="outline">
          Connect Google
        </Button>
      </div>
    </div>
  );
}

/**
 * Role-aware Settings Grid Skeleton
 * Ensures exact card composition for each user role.
 */
export function SettingsGridSkeleton({
  role = "CLIENT",
  count,
}: {
  role?: "CLIENT" | "ADMIN" | "PRACTITIONER";
  count?: number;
}) {
  if (role === "ADMIN") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ProfileCardSkeleton />
        <PasswordCardSkeleton />
        <MFACardSkeleton />
      </div>
    );
  }

  if (role === "PRACTITIONER") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ProfileCardSkeleton />
        <AvailabilityCardSkeleton />
        <PasswordCardSkeleton />
        <MFACardSkeleton />
      </div>
    );
  }

  // Default: CLIENT
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <PasswordCardSkeleton />
      <MFACardSkeleton />
      <GoogleCardSkeleton />
    </div>
  );
}
