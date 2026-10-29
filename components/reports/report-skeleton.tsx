import { Skeleton } from "@/components/ui/skeleton";

export function ReportSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Filter bar placeholder */}
      <div className="h-16 rounded-xl border border-border bg-card p-4 flex items-center justify-between">
        <div className="flex gap-3">
          <Skeleton className="h-9 w-32 rounded-lg bg-muted" />
          <Skeleton className="h-9 w-48 rounded-lg bg-muted" />
        </div>
        <Skeleton className="h-9 w-28 rounded-lg bg-muted" />
      </div>

      {/* KPI Cards placeholder */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 rounded-xl border border-border bg-card p-5 flex flex-col justify-between"
          >
            <Skeleton className="h-4 w-28 bg-muted" />
            <Skeleton className="h-8 w-36 bg-muted" />
            <Skeleton className="h-3 w-44 bg-muted" />
          </div>
        ))}
      </div>

      {/* Tab bar placeholder */}
      <div className="h-10 border-b border-border flex gap-4">
        <Skeleton className="h-8 w-32 bg-muted" />
        <Skeleton className="h-8 w-36 bg-muted" />
        <Skeleton className="h-8 w-32 bg-muted" />
        <Skeleton className="h-8 w-28 bg-muted" />
      </div>

      {/* Content grid placeholder */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-44 rounded-xl border border-border bg-card p-5 flex flex-col justify-between"
          >
            <Skeleton className="h-4 w-24 bg-muted" />
            <Skeleton className="h-7 w-32 bg-muted" />
            <Skeleton className="h-3 w-40 bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
