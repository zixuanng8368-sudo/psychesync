import { CalendarCheck, FolderHeart, ShieldCheck, Users } from "lucide-react";
import ClientFilterBar from "@/app/dashboard/client/_components/client-filter-bar";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Precision Skeleton for Admin Client Management Directory
 * Preserves structural metric cards, real labels, search shell, and table headers.
 * Only dynamic client data rows and KPI counts pulse.
 */
export default function AdminClientSkeleton() {
  return (
    <div className="space-y-6">
      {/* 1. Metric Cards - Real Icons & Labels, Only Numbers Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Clients */}
        <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Total Clients
            </p>
            <div className="mt-1">
              <Skeleton className="h-7 w-12" />
            </div>
          </div>
        </div>

        {/* Active Cases */}
        <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <FolderHeart className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Active Cases
            </p>
            <div className="mt-1">
              <Skeleton className="h-7 w-12" />
            </div>
          </div>
        </div>

        {/* Completed Sessions */}
        <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Completed Sessions
            </p>
            <div className="mt-1">
              <Skeleton className="h-7 w-12" />
            </div>
          </div>
        </div>

        {/* Emergency Governance */}
        <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Emergency Contacts
            </p>
            <div className="mt-1">
              <Skeleton className="h-7 w-14" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Search & Filters */}
      <ClientFilterBar />

      {/* 3. Table Skeleton - Real Headers, Pulsing Rows */}
      <div className="w-full overflow-x-auto rounded-lg border border-border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <tr>
              <th scope="col" className="px-6 py-3.5">
                Client
              </th>
              <th scope="col" className="px-6 py-3.5">
                Phone
              </th>
              <th scope="col" className="px-6 py-3.5">
                Email
              </th>
              <th scope="col" className="px-6 py-3.5">
                Cases
              </th>
              <th scope="col" className="px-6 py-3.5">
                Emergency Contact
              </th>
              <th scope="col" className="px-6 py-3.5 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border animate-pulse">
            {Array.from({ length: 5 }).map((_, index) => (
              <tr key={index}>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </td>
                <td className="px-6 py-4">
                  <Skeleton className="h-4 w-28" />
                </td>
                <td className="px-6 py-4">
                  <Skeleton className="h-4 w-36" />
                </td>
                <td className="px-6 py-4">
                  <Skeleton className="h-6 w-28 rounded-sm" />
                </td>
                <td className="px-6 py-4">
                  <Skeleton className="h-6 w-32 rounded-sm" />
                </td>
                <td className="px-6 py-4">
                  <div className="flex justify-end">
                    <Skeleton className="h-8 w-16 rounded-md" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 4. Pagination Shell */}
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
