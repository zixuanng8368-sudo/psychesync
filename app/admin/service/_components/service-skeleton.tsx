import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Precision Skeleton for Admin Service Management Catalog
 * Preserves search shell, "+ New Service" button shell, and service card metrics (DURATION, PRICE, MODE).
 * Only dynamic values, badges, and titles pulse.
 */
export default function ServiceSkeleton() {
  return (
    <div className="space-y-6">
      {/* 1. Search and Action Bar Shell */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            disabled
            className="w-full rounded-md border border-input bg-background pl-9 pr-3 py-2 text-sm outline-none"
            placeholder="Search services by name or code..."
          />
        </div>
        <Button disabled>
          <Plus className="mr-2 h-4 w-4" />
          New Service
        </Button>
      </div>

      {/* 2. Service Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <article
            key={index}
            className="flex flex-col justify-between rounded-lg border bg-background p-5 shadow-xs"
          >
            <div>
              {/* Header: Title, Badge, Actions */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-5 w-44" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-3.5 w-full" />
                  <Skeleton className="h-3.5 w-3/4" />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Skeleton className="h-5 w-10 rounded-full" />
                  <Skeleton className="h-8 w-12 rounded-md" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
              </div>

              {/* Stats Grid: Real Labels (Duration, Price, Mode), Pulsing Values */}
              <dl className="mt-4 grid grid-cols-3 gap-2 border-t pt-3">
                <div className="min-w-0">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Duration
                  </dt>
                  <dd className="mt-1">
                    <Skeleton className="h-4 w-14" />
                  </dd>
                </div>

                <div className="min-w-0">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Price
                  </dt>
                  <dd className="mt-1">
                    <Skeleton className="h-4 w-18" />
                  </dd>
                </div>

                <div className="min-w-0">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Mode
                  </dt>
                  <dd className="mt-1 flex gap-1">
                    <Skeleton className="h-5 w-14 rounded-full" />
                  </dd>
                </div>
              </dl>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
