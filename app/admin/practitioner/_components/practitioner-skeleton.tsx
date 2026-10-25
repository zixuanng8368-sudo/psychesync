import { Skeleton } from "@/components/ui/skeleton";

export default function PractitionerSkeleton() {
  return (
    <div className="space-y-6">
      {/* 1. Top KPI Summary Metric Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs"
          >
            <Skeleton className="h-12 w-12 rounded-xl shrink-0" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-6 w-16" />
            </div>
          </div>
        ))}
      </div>

      {/* 2. Search & Action Bar Skeleton */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <Skeleton className="h-9 w-full sm:w-72 rounded-md" />
        <Skeleton className="h-9 w-36 rounded-md shrink-0" />
      </div>

      {/* 3. Table Container Skeleton */}
      <div className="overflow-hidden rounded-xl border bg-card">
        {/* Table Header */}
        <div className="grid grid-cols-6 gap-4 border-b bg-muted/40 px-6 py-3.5 text-xs font-medium text-muted-foreground">
          <Skeleton className="h-4 w-28 col-span-2" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-16 ml-auto" />
        </div>

        {/* Table Rows */}
        <div className="divide-y divide-border">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="grid grid-cols-6 items-center gap-4 px-6 py-4"
            >
              {/* Practitioner info: Avatar + Names */}
              <div className="col-span-2 flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                <div className="space-y-1.5 flex-1 min-w-0">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-40" />
                </div>
              </div>

              {/* Qualifications & Specialization */}
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-24 rounded-full" />
                <Skeleton className="h-3 w-32" />
              </div>

              {/* License Number */}
              <div>
                <Skeleton className="h-5 w-20 rounded-md" />
              </div>

              {/* Assigned Services / Schedule */}
              <div className="flex flex-wrap gap-1">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-12 rounded-full" />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2">
                <Skeleton className="h-8 w-8 rounded-md" />
                <Skeleton className="h-8 w-8 rounded-md" />
                <Skeleton className="h-8 w-8 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Pagination Skeleton */}
      <div className="flex items-center justify-between pt-2">
        <Skeleton className="h-4 w-32" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-8 rounded-md" />
          <Skeleton className="h-8 w-8 rounded-md" />
          <Skeleton className="h-8 w-8 rounded-md" />
        </div>
      </div>
    </div>
  );
}
