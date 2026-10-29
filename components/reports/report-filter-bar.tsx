"use client";

import { useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Calendar, Filter, Printer, User, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PractitionerDropdownOption, ReportTimeRange } from "@/type/reports";

interface ReportFilterBarProps {
  isAdmin: boolean;
  selectedTimeRange: ReportTimeRange;
  selectedPractitionerId?: string;
  practitioners: PractitionerDropdownOption[];
  scopedPractitionerName?: string | null;
}

const TIME_RANGE_OPTIONS: { value: ReportTimeRange; label: string }[] = [
  { value: "all", label: "All Time" },
  { value: "this_month", label: "This Month" },
  { value: "last_30_days", label: "Last 30 Days" },
  { value: "this_quarter", label: "This Quarter" },
  { value: "this_year", label: "This Year" },
  { value: "today", label: "Today" },
];

export function ReportFilterBar({
  isAdmin,
  selectedTimeRange,
  selectedPractitionerId,
  practitioners,
  scopedPractitionerName,
}: Readonly<ReportFilterBarProps>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const handleFilterChange = (key: string, value: string) => {
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "ALL") {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-4 bg-card rounded-xl border border-border shadow-xs print:hidden">
      {/* Left Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Time Range Filter */}
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="text-xs font-medium text-muted-foreground hidden sm:inline">
            Period:
          </span>
          <select
            value={selectedTimeRange}
            onChange={(e) =>
              handleFilterChange("timeRange", e.target.value as ReportTimeRange)
            }
            aria-label="Filter by Time Range"
            className="h-9 text-xs rounded-lg border border-input bg-background px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-medium"
          >
            {TIME_RANGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Practitioner Filter - Admin Only */}
        {isAdmin ? (
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="text-xs font-medium text-muted-foreground hidden sm:inline">
              Clinician:
            </span>
            <select
              value={selectedPractitionerId || "ALL"}
              onChange={(e) =>
                handleFilterChange("practitionerId", e.target.value)
              }
              aria-label="Filter by Clinician"
              className="h-9 text-xs rounded-lg border border-input bg-background px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary shadow-xs font-medium max-w-[240px]"
            >
              <option value="ALL">All Practitioners (Clinic-Wide)</option>
              {practitioners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.specialization ? `(${p.specialization})` : ""}
                </option>
              ))}
            </select>
          </div>
        ) : (
          scopedPractitionerName && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium border border-primary/20">
              <User className="h-3.5 w-3.5" />
              <span>Restricted: {scopedPractitionerName}</span>
            </div>
          )
        )}

        {isPending && (
          <RefreshCw className="h-4 w-4 text-muted-foreground animate-spin ml-1" />
        )}
      </div>

      {/* Right Actions */}
      <div className="flex items-center justify-end gap-2">
        <Button
          onClick={handlePrint}
          variant="outline"
          size="sm"
          className="gap-2 text-xs h-9"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>Print / Export PDF</span>
        </Button>
      </div>
    </div>
  );
}
