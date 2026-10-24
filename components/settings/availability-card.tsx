import { Calendar, Clock } from "lucide-react";
import Badge from "@/components/badge";
import { getPractitionerAvailability } from "@/data-access/availability";
import AvailabilityForm from "./availability-form";

export default async function AvailabilityCard() {
  const days = await getPractitionerAvailability();
  const activeCount = days.filter((d) => d.is_available).length;

  return (
    <div className="max-w-xl rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md w-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4 mb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold tracking-tight">
              Working Hours & Availability
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Customize your weekly schedule and available consultation hours
          </p>
        </div>

        <Badge variant={activeCount > 0 ? "success" : "outline"}>
          <Calendar className="h-3.5 w-3.5 mr-1" />
          {activeCount > 0 ? `${activeCount} Days Active` : "No Days Active"}
        </Badge>
      </div>

      {/* Description & Form */}
      <div className="space-y-5">
        <p className="text-sm text-muted-foreground leading-relaxed">
          Set your weekly recurring working hours. Clients booking appointments
          will only be offered time slots during your active availability.
        </p>

        <AvailabilityForm initialDays={days} />
      </div>
    </div>
  );
}
