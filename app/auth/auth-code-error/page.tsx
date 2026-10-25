"use client";

import { Suspense, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const noopSubscribe = () => () => {};

function AuthCodeErrorContent() {
  const searchParams = useSearchParams();
  const hash = useSyncExternalStore(
    noopSubscribe,
    () => (typeof window !== "undefined" ? window.location.hash.slice(1) : ""),
    () => "",
  );

  const hashParams = new URLSearchParams(hash);

  const error =
    searchParams.get("error") ||
    hashParams.get("error");

  const errorCode =
    searchParams.get("error_code") ||
    hashParams.get("error_code");

  const errorDescription =
    searchParams.get("error_description") ||
    hashParams.get("error_description");

  return (
    <div className="max-w-md rounded-lg border border-red-200 bg-red-50 p-6 shadow-sm">
      <h1 className="text-xl font-bold text-red-700">Authentication Error</h1>

      <p className="mt-3 text-sm text-red-600">
        {errorDescription || error || "An unknown authentication error occurred."}
      </p>

      {errorCode && (
        <code className="mt-2 inline-block rounded bg-red-100 px-2 py-1 text-xs text-red-800">
          Code: {errorCode}
        </code>
      )}

      <div className="mt-6">
        <Link
          href="/auth/login"
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          Back to Login
        </Link>
      </div>
    </div>
  );
}

export default function AuthCodeErrorPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading error details...</p>}>
        <AuthCodeErrorContent />
      </Suspense>
    </main>
  );
}
