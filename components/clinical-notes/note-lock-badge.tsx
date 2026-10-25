import { ShieldCheck } from "lucide-react";
import { formatDateTime } from "@/util/formatter";

interface NoteLockBadgeProps {
  lockedAt: string | null;
  className?: string;
}

export function NoteLockBadge({ lockedAt, className = "" }: Readonly<NoteLockBadgeProps>) {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 ${className}`}
    >
      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
      <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1.5">
        <span className="font-semibold">Signed & Locked</span>
        {lockedAt && (
          <span className="text-emerald-700/80 dark:text-emerald-400/80">
            • {formatDateTime ? formatDateTime(lockedAt) : new Date(lockedAt).toLocaleString()}
          </span>
        )}
        <span className="text-[11px] text-muted-foreground hidden md:inline">
          (Protected against modifications)
        </span>
      </div>
    </div>
  );
}
