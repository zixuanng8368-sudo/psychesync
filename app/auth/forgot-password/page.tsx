import EmailForm from "../_components/email-form";

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Forgot Password</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter your email address and we&apos;ll send you a link to reset your
            password.
          </p>
        </div>

        <div className="rounded-lg border bg-background p-6 shadow-sm">
          <EmailForm />
        </div>
      </div>
    </main>
  );
}