import { Skeleton } from "@/components/ui/skeleton";

export default function ResourceListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="flex h-full min-h-120 flex-col overflow-hidden rounded-lg border bg-background shadow-sm"
        >
          {/* Image */}
          <Skeleton className="h-48 w-full rounded-none" />

          {/* Content */}
          <div className="flex flex-1 flex-col p-5">
            {/* Category + type */}
            <div className="flex h-6 items-center justify-between gap-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-16" />
            </div>

            {/* Title */}
            <div className="mt-3 space-y-2">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-3/4" />
            </div>

            {/* Description */}
            <div className="mt-3 space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>

            {/* Author */}
            <Skeleton className="mt-3 h-4 w-36" />

            {/* Status / Published */}
            <Skeleton className="mt-2 h-4 w-28" />
          </div>

          {/* Buttons */}
          <div className="flex gap-2 p-5 pt-0">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 flex-1" />
          </div>
        </div>
      ))}
    </div>
  );
}