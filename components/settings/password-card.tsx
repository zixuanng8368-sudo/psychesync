import PasswordForm from "./password-form";

export default function PasswordCard() {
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

        <div className="pt-2">
          <PasswordForm />
        </div>
      </div>
    </div>
  );
}