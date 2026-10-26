import Link from "next/link";
import { Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyAppointmentStateProps {
  title?: string;
  description?: string;
  showAction?: boolean;
  onResetFilters?: () => void;
}

export function EmptyAppointmentState({
  title = "No appointments scheduled",
  description = "You don't have any appointments in this category. Browse available counselling services to book your next session.",
  showAction = true,
  onResetFilters,
}: Readonly<EmptyAppointmentStateProps>) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center bg-muted/20 my-auto min-h-[360px]">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
        <Calendar className="h-7 w-7" />
      </div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-sm text-muted-foreground max-w-sm mt-1 mb-6">
        {description}
      </p>
      <div className="flex items-center gap-3">
        {onResetFilters && (
          <Button
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="text-xs"
          >
            Reset Filters
          </Button>
        )}
        {showAction && (
          <Link
            href="/portal/appointments/new"
            className="rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow hover:opacity-90 transition"
          >
            Browse Services & Book
          </Link>
        )}
      </div>
    </div>
  );
}
