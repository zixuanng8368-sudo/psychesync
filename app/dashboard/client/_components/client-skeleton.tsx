import { CalendarCheck, FolderHeart, Users, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";

export default function ClientSkeleton() {
  return (
    <div className="space-y-6">
      {/* Metric Cards Skeleton - Real Icons and Labels, Only Numbers Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* 1. Total Clients */}
        <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Total Clients
            </p>
            <Skeleton className="h-7 w-12" />
          </div>
        </div>

        {/* 2. Active Cases */}
        <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <FolderHeart className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Active Cases
            </p>
            <Skeleton className="h-7 w-12" />
          </div>
        </div>

        {/* 3. Completed Sessions */}
        <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Completed Sessions
            </p>
            <Skeleton className="h-7 w-12" />
          </div>
        </div>
      </div>

      {/* Search & Filter Controls Shell - Real Labels */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="w-full sm:w-80 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search clients..."
            disabled
            className="pl-9 text-xs h-9 bg-background"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled
            className="h-9 px-3 text-xs font-medium rounded-md border border-border bg-card text-muted-foreground flex items-center justify-between min-w-[110px]"
          >
            <span>All Cases</span>
            <span className="text-[10px] ml-1">▼</span>
          </button>
          <button
            type="button"
            disabled
            className="h-9 px-3 text-xs font-medium rounded-md border border-border bg-card text-muted-foreground flex items-center justify-between min-w-[110px]"
          >
            <span>All Genders</span>
            <span className="text-[10px] ml-1">▼</span>
          </button>
        </div>
      </div>

      {/* Table Skeleton - Real Table Headers, Pulsing Data Rows */}
      <div className="w-full overflow-x-auto rounded-lg border border-border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-6 py-3.5">Client</th>
              <th className="px-6 py-3.5">Phone</th>
              <th className="px-6 py-3.5">Email</th>
              <th className="px-6 py-3.5">Cases</th>
              <th className="px-6 py-3.5">Emergency Contact</th>
              <th className="px-6 py-3.5 text-right">Actions</th>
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
                  <Skeleton className="h-5 w-20 rounded-full" />
                </td>
                <td className="px-6 py-4">
                  <Skeleton className="h-4 w-28" />
                </td>
                <td className="px-6 py-4 text-right">
                  <Skeleton className="h-8 w-8 ml-auto rounded-md" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
