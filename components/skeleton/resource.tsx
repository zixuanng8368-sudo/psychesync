import { Skeleton } from "@/components/ui/skeleton";

export default function ResourceDetailSkeleton() {
  return (
    <div className="space-y-8">
      {/* Cover Image */}
      <Skeleton className="aspect-video w-full rounded-xl" />

      {/* Header */}
      <div className="space-y-4">
        <div className="space-y-2">
          {/* Category */}
          <Skeleton className="h-4 w-24" />

          {/* Title */}
          <Skeleton className="h-10 w-3/4" />

          {/* Description */}
          <div className="space-y-2">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-5/6" />
          </div>
        </div>

        {/* Practitioner / Date */}
        <div className="space-y-2 border-y py-4">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>

      {/* Content */}
      <div className="space-y-3">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-11/12" />
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-5 w-full" />
      </div>

      {/* Attachment */}
      <div className="space-y-3 border-t pt-6">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-5 w-64" />
      </div>

      {/* Comments */}
      <div className="space-y-4 border-t pt-6">
        <Skeleton className="h-6 w-32" />

        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-md" />
          <Skeleton className="h-20 w-full rounded-md" />
        </div>
      </div>
    </div>
  );
}