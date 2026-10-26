import { Suspense } from "react";
import LoginForm from "../_components/login-form";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4 py-8">
      <div className="w-full max-w-md">
        <Suspense fallback={<div className="h-96 w-full animate-pulse rounded-lg bg-card" />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
