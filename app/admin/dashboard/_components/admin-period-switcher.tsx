"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AdminDashboardRange } from "@/type/dashboard";
import { Calendar } from "lucide-react";

interface AdminPeriodSwitcherProps {
  currentRange: AdminDashboardRange;
}

export function AdminPeriodSwitcher({ currentRange }: AdminPeriodSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleSelect = (range: AdminDashboardRange) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("range", range);
    router.push(`${pathname}?${params.toString()}`);
  };

  const options: { label: string; value: AdminDashboardRange }[] = [
    { label: "This Month", value: "month" },
    { label: "Last 30 Days", value: "30d" },
    { label: "Year-to-Date", value: "ytd" },
  ];

  return (
    <div className="flex items-center gap-1.5 p-1 bg-muted/60 rounded-lg border">
      <div className="hidden sm:flex items-center gap-1 px-2 text-xs text-muted-foreground font-medium">
        <Calendar className="h-3.5 w-3.5" />
        <span>Period:</span>
      </div>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => handleSelect(opt.value)}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
            currentRange === opt.value
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
