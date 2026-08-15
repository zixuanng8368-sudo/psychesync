"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ServiceError({
  error,
  reset,
}: Readonly<ErrorPageProps>) {
  useEffect(() => {
    console.error("Service page error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-6">
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold">
            Unable to load practitioners
          </h2>

          <p className="text-muted-foreground">
            Something went wrong while loading the practitioner
            management page. Please try again.
          </p>
        </div>

        <div className="flex justify-center gap-3">
          <Button onClick={() => reset()}>
            Try Again
          </Button>

          <Button asChild variant="outline">
            <Link href="/admin/dashboard">
              Back to Dashboard Page
            </Link>
          </Button>
        </div>

        {process.env.NODE_ENV === "development" && (
          <div className="rounded-md border bg-muted p-3 text-left">
            <p className="mb-1 text-xs font-medium text-muted-foreground">
              Development Error
            </p>

            <p className="wrap-break-word text-sm">
              {error.message}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

