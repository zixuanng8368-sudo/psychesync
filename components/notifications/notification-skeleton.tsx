import { CheckCheck, Filter, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export function NotificationListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="divide-y divide-border/60 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="group relative flex items-start gap-3 rounded-lg p-3 text-left transition-colors select-none"
        >
          {/* Category Icon Badge */}
          <Skeleton className="size-8 rounded-full shrink-0 mt-0.5" />

          {/* Notification Text Body */}
          <div className="flex-1 min-w-0 pr-12 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-4 w-36" />
            </div>
            <Skeleton className="h-3.5 w-5/6" />
          </div>

          {/* Timestamp */}
          <div className="shrink-0 flex items-center">
            <Skeleton className="h-3 w-14" />
          </div>
        </div>
      ))}
    </div>
  );
}

const STATIC_CATEGORIES = [
  "All Types",
  "Messages",
  "Appointments",
  "Assessments",
  "Cases",
  "Resources",
  "Billing",
  "System",
  "General",
];

export function NotificationCenterSkeleton() {
  return (
    <main className="w-full flex flex-col p-6 gap-6">
      {/* Page Header - Fully rendered real text and buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Notification Center
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Stay updated with your appointments, inbox messages, and case activities.
          </p>
        </div>

        {/* Global Bulk Actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled
            className="text-xs opacity-60"
          >
            <CheckCheck className="size-4 mr-1.5" />
            Mark all as read
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled
            className="text-xs opacity-60"
          >
            <Trash2 className="size-4 mr-1.5" />
            Clear all
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar - Real UI Shell */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search notifications..."
            disabled
            className="pl-8 pr-8 text-xs h-9 bg-background"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-muted p-1 text-xs">
            <button
              type="button"
              disabled
              className="rounded-md px-3 py-1 font-medium bg-background text-foreground shadow-xs"
            >
              All
            </button>
            <button
              type="button"
              disabled
              className="rounded-md px-3 py-1 font-medium text-muted-foreground"
            >
              Unread
            </button>
          </div>
        </div>
      </div>

      {/* Notification Type Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <Filter className="size-3.5 text-muted-foreground mr-1 shrink-0" />
        {STATIC_CATEGORIES.map((label, idx) => (
          <button
            key={label}
            type="button"
            disabled
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors shrink-0 ${
              idx === 0
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Notification Cards Container */}
      <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
        <NotificationListSkeleton count={5} />
      </div>
    </main>
  );
}
