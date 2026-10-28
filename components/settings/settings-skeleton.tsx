import { Skeleton } from "@/components/ui/skeleton";

interface SettingsCardSkeletonProps {
  title: string;
  subtitle: string;
  description: string;
  children: React.ReactNode;
}

export function SettingsCardSkeleton({
  title,
  subtitle,
  description,
  children,
}: Readonly<SettingsCardSkeletonProps>) {
  return (
    <div className="max-w-xl w-full rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
      {/* Header - Real Text */}
      <div className="border-b border-border pb-4 space-y-1">
        <h2 className="text-lg font-bold tracking-tight text-foreground">{title}</h2>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>

      {/* Description - Real Text */}
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
        <div className="animate-pulse">{children}</div>
      </div>
    </div>
  );
}

export function ProfileCardSkeleton() {
  return (
    <SettingsCardSkeleton
      title="Profile Information"
      subtitle="Manage your personal information"
      description="View and update your personal information, including your name, profile picture, and contact details."
    >
      <div className="space-y-4 pt-1">
        <div className="flex items-center gap-4">
          <Skeleton className="h-16 w-16 rounded-full shrink-0" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-9 w-full rounded-md" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-9 w-full rounded-md" />
          </div>
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-9 w-full rounded-md" />
        </div>
        <div className="pt-2 flex justify-end">
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
      </div>
    </SettingsCardSkeleton>
  );
}

export function AvailabilityCardSkeleton() {
  return (
    <SettingsCardSkeleton
      title="Weekly Availability Schedule"
      subtitle="Configure your recurring weekly consultation slots"
      description="Set your regular working hours for each day of the week to accept appointments from clients."
    >
      <div className="space-y-3 pt-1">
        {["Monday", "Tuesday", "Wednesday", "Thursday"].map((day) => (
          <div key={day} className="flex items-center justify-between py-1 border-b border-border/40">
            <span className="text-xs font-medium text-muted-foreground">{day}</span>
            <div className="flex items-center gap-2">
              <Skeleton className="h-7 w-20 rounded-md" />
              <span className="text-xs text-muted-foreground">-</span>
              <Skeleton className="h-7 w-20 rounded-md" />
            </div>
          </div>
        ))}
        <div className="pt-2 flex justify-end">
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
      </div>
    </SettingsCardSkeleton>
  );
}

export function PasswordCardSkeleton() {
  return (
    <SettingsCardSkeleton
      title="Change Your Password"
      subtitle="Keep your account secure with a strong password"
      description="Update your account password regularly to help protect your account from unauthorized access."
    >
      <div className="space-y-3 pt-1">
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-9 w-full rounded-md" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-9 w-full rounded-md" />
        </div>
        <div className="pt-2 flex justify-end">
          <Skeleton className="h-9 w-36 rounded-md" />
        </div>
      </div>
    </SettingsCardSkeleton>
  );
}

export function MFACardSkeleton() {
  return (
    <SettingsCardSkeleton
      title="Two-Factor Authentication"
      subtitle="Add an extra layer of security to your account"
      description="Protect your account by requiring an authenticator code when logging in."
    >
      <div className="space-y-4 pt-1">
        <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-16 rounded-full" />
            </div>
            <Skeleton className="h-3 w-44" />
          </div>
          <Skeleton className="h-6 w-11 rounded-full" />
        </div>
        <div className="pt-2 flex justify-end">
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
      </div>
    </SettingsCardSkeleton>
  );
}

export function GoogleCardSkeleton() {
  return (
    <SettingsCardSkeleton
      title="Google Account"
      subtitle="Manage your linked Google account"
      description="Connect your Google account for quick and secure single sign-on access."
    >
      <div className="space-y-4 pt-1">
        <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30">
          <div className="space-y-1">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-8 w-24 rounded-md" />
        </div>
      </div>
    </SettingsCardSkeleton>
  );
}

export function SettingsGridSkeleton({ count = 4 }: { count?: number }) {
  if (count === 3) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <PasswordCardSkeleton />
        <MFACardSkeleton />
        <GoogleCardSkeleton />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <ProfileCardSkeleton />
      <AvailabilityCardSkeleton />
      <PasswordCardSkeleton />
      <MFACardSkeleton />
    </div>
  );
}

export function SettingsPageSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="w-full flex flex-col p-6 space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage your account profile, preferences, and security settings.
        </p>
      </div>

      <SettingsGridSkeleton count={count} />
    </div>
  );
}
