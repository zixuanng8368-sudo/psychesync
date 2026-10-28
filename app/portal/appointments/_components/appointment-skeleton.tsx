import { Filter, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Precision Skeleton for Client Appointments List
 * Preserves structural search bar, segmented mode controls, pill status tabs, and appointment cards.
 * Matches `AppointmentList` and `AppointmentCard` exactly.
 */
export function AppointmentsSkeleton() {
  return (
    <div className="space-y-6">
      {/* 1. Filter and Search Bar (matching Notification Center UI) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search appointments by service or practitioner..."
            disabled
            className="pl-8 pr-8 text-xs h-9 bg-background"
          />
        </div>

        {/* Segmented Controls for Attendance Mode */}
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-muted p-1 text-xs">
            <button
              type="button"
              disabled
              className="rounded-md px-3 py-1 font-medium transition-colors bg-background text-foreground shadow-xs"
            >
              All Modes
            </button>
            <button
              type="button"
              disabled
              className="rounded-md px-3 py-1 font-medium transition-colors text-muted-foreground"
            >
              Physical
            </button>
            <button
              type="button"
              disabled
              className="rounded-md px-3 py-1 font-medium transition-colors text-muted-foreground"
            >
              Online
            </button>
          </div>
        </div>
      </div>

      {/* 2. Appointment Status Filters (Pills with Filter icon) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <Filter className="size-3.5 text-muted-foreground mr-1 shrink-0" />
        <button
          type="button"
          disabled
          className="rounded-full px-3 py-1 text-xs font-medium transition-colors shrink-0 flex items-center gap-1.5 bg-primary text-primary-foreground"
        >
          <span>Upcoming</span>
        </button>
        <button
          type="button"
          disabled
          className="rounded-full px-3 py-1 text-xs font-medium transition-colors shrink-0 flex items-center gap-1.5 bg-muted text-muted-foreground"
        >
          <span>Completed</span>
        </button>
        <button
          type="button"
          disabled
          className="rounded-full px-3 py-1 text-xs font-medium transition-colors shrink-0 flex items-center gap-1.5 bg-muted text-muted-foreground"
        >
          <span>Cancelled</span>
        </button>
        <button
          type="button"
          disabled
          className="rounded-full px-3 py-1 text-xs font-medium transition-colors shrink-0 flex items-center gap-1.5 bg-muted text-muted-foreground"
        >
          <span>All</span>
        </button>
      </div>

      {/* 3. Appointment Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col justify-between w-full rounded-2xl border bg-card p-5 text-card-foreground shadow-sm transition duration-200"
          >
            {/* Header: Practitioner profile & status badge */}
            <div className="flex items-center justify-between pb-3.5 border-b border-border/60">
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                <div>
                  <Skeleton className="h-4 w-28" />
                  <p className="text-xs text-muted-foreground mt-0.5">Practitioner</p>
                </div>
              </div>

              <Skeleton className="h-5 w-20 rounded-full" />
            </div>

            {/* Middle Content: Service & Schedule Details */}
            <div className="flex-1 py-4 space-y-3">
              <div>
                <Skeleton className="h-4 w-36" />
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1 font-medium">
                  <Skeleton className="h-3 w-14" />
                  <span>•</span>
                  <Skeleton className="h-3 w-12" />
                  <span>•</span>
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>

              {/* Schedule Box - Real labels */}
              <div className="rounded-xl bg-muted/40 p-3 text-xs space-y-1.5 border border-border/40">
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Date:</span>
                  <Skeleton className="h-3.5 w-24" />
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Time:</span>
                  <Skeleton className="h-3.5 w-32" />
                </div>
                <div className="flex justify-between pt-1.5 border-t border-border/50">
                  <span className="text-muted-foreground font-medium">Billing:</span>
                  <Skeleton className="h-3.5 w-16" />
                </div>
              </div>
            </div>

            {/* Footer: Action button */}
            <div className="space-y-2 pt-3 border-t border-border/60">
              <div className="min-h-9 flex items-center">
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
