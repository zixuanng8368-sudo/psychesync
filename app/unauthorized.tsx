import Link from "next/link";

export default function Unauthorized() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4 py-8">
      <div className="w-full max-w-md text-center">
        <div className="rounded-lg border bg-background p-8 shadow-sm">
          <p className="text-sm font-medium text-muted-foreground">
            Error 401
          </p>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            Authentication required
          </h1>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            You need to sign in to access this page. Please sign in to
            continue.
          </p>

          <div className="mt-6">
            <Link
              href="/auth/login"
              className="inline-flex w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

