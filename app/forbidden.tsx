import Link from "next/link";

export default function Forbidden() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4 py-8">
      <div className="w-full max-w-md text-center">
        <div className="rounded-lg border bg-background p-8 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">
            Error 403
          </p>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            Access denied
          </h1>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            You are signed in, but you do not have permission to access this
            page.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/"
              className="inline-flex flex-1 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-muted"
            >
              Go home
            </Link>

            <Link
              href="/auth/login"
              className="inline-flex flex-1 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

