import { CalendarCheck, Plus, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import SearchBar from "@/components/searchbar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/**
 * Precision Skeleton for Admin Practitioner Management Page
 * Preserves structural metric cards, real labels, search shell, and table headers.
 * Only dynamic clinician data rows and KPI counts pulse.
 */
export default function PractitionerSkeleton() {
  return (
    <div className="space-y-6">
      {/* 1. Top KPI Summary Metric Cards - Real Icons & Labels, Only Counts Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Total Clinicians */}
        <div className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Total Clinicians
            </p>
            <div className="mt-1">
              <Skeleton className="h-7 w-12" />
            </div>
          </div>
        </div>

        {/* Card 2: Specializations */}
        <div className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Specializations
            </p>
            <div className="mt-1">
              <Skeleton className="h-7 w-12" />
            </div>
          </div>
        </div>

        {/* Card 3: Active Schedules */}
        <div className="flex items-center gap-4 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Active Schedules
            </p>
            <div className="mt-1">
              <Skeleton className="h-7 w-16" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Search & Action Bar Shell */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <SearchBar placeholder="Search by clinician name or email..." />
        <Button disabled className="shrink-0 gap-1.5 shadow-xs">
          <Plus className="h-4 w-4" />
          <span>New Practitioner</span>
        </Button>
      </div>

      {/* 3. Table Container - Real Headers, Pulsing Data Rows */}
      <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="min-w-[220px]">Practitioner</TableHead>
              <TableHead className="min-w-[160px]">Credentials & Focus</TableHead>
              <TableHead className="min-w-[120px]">License Number</TableHead>
              <TableHead className="min-w-[180px]">Assigned Services</TableHead>
              <TableHead className="min-w-[110px]">Availability</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody className="divide-y divide-border animate-pulse">
            {Array.from({ length: 5 }).map((_, idx) => (
              <TableRow key={idx}>
                {/* Practitioner Info: Avatar + Names */}
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-40" />
                    </div>
                  </div>
                </TableCell>

                {/* Credentials & Focus */}
                <TableCell>
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-28 rounded-sm" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                </TableCell>

                {/* License Number */}
                <TableCell>
                  <Skeleton className="h-5 w-20 rounded-md" />
                </TableCell>

                {/* Assigned Services */}
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="h-5 w-12 rounded-full" />
                  </div>
                </TableCell>

                {/* Availability */}
                <TableCell>
                  <Skeleton className="h-5 w-14 rounded-full" />
                </TableCell>

                {/* Actions */}
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <Skeleton className="h-8 w-8 rounded-md" />
                    <Skeleton className="h-8 w-8 rounded-md" />
                    <Skeleton className="h-8 w-8 rounded-md" />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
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
