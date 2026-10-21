import UpdatePasswordForm from "../_components/update-password-form";

export default function UpdatePasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        <div className="">
          <h1 className="text-2xl font-semibold tracking-tight">
            Reset your password
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Enter a new password for your account.
          </p>
        </div>

        <div className="rounded-lg border bg-background p-6 shadow-sm">
          <UpdatePasswordForm />
        </div>
      </div>
    </main>
  );
}

