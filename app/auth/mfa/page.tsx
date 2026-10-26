import { Suspense } from "react";
import MFAForm from "../_components/mfa-form";

export default function MfaPage() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center">
      <Suspense fallback={<div className="h-96 w-full animate-pulse rounded-lg bg-card" />}>
        <MFAForm />
      </Suspense>
    </main>
  );
}
