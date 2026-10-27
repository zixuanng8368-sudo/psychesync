"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import SearchBar from "@/components/searchbar";
import Filter from "@/components/filter";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";

const CASE_OPTIONS = [
  { label: "Active Cases", value: "ACTIVE" },
  { label: "Closed Cases", value: "CLOSED" },
  { label: "No Case", value: "NONE" },
] as const;

const GENDER_OPTIONS = [
  { label: "Male", value: "MALE" },
  { label: "Female", value: "FEMALE" },
] as const;

const EMERGENCY_OPTIONS = [
  { label: "Has Contact", value: "COMPLETE" },
  { label: "Missing Contact", value: "MISSING" },
] as const;

export default function ClientFilterBar() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { replace } = useRouter();

  const hasActiveFilters =
    Boolean(searchParams.get("search")) ||
    Boolean(searchParams.get("caseStatus")) ||
    Boolean(searchParams.get("gender")) ||
    Boolean(searchParams.get("emergencyStatus"));

  function handleReset() {
    replace(pathname, { scroll: false });
  }

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
      {/* Search Input */}
      <div className="w-full sm:w-80">
        <SearchBar placeholder="Search clients..." />
      </div>

      {/* Filters and Reset */}
      <div className="flex flex-wrap items-center gap-2">
        <Filter
          name="caseStatus"
          options={CASE_OPTIONS}
          placeholder="All Cases"
        />
        <Filter
          name="gender"
          options={GENDER_OPTIONS}
          placeholder="All Genders"
        />
        <Filter
          name="emergencyStatus"
          options={EMERGENCY_OPTIONS}
          placeholder="Emergency Contact"
        />

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1.5"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </Button>
        )}
      </div>
    </div>
  );
}
