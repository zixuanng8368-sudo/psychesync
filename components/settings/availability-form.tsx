"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Clock,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  CalendarDays,
  Copy,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Badge from "@/components/badge";
import {
  DayAvailability,
  DAY_LABELS,
  DayOfWeek,
  DAYS_OF_WEEK,
} from "@/type/availability";

interface AvailabilityFormProps {
  initialDays: DayAvailability[];
}

function getDurationLabel(start: string, end: string): string {
  if (!start || !end) return "";
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const totalMinutes = eh * 60 + em - (sh * 60 + sm);
  if (totalMinutes <= 0) return "";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (minutes === 0) return `${hours} hrs`;
  return `${hours}h ${minutes}m`;
}

export default function AvailabilityForm({
  initialDays,
}: Readonly<AvailabilityFormProps>) {
  const [days, setDays] = useState<DayAvailability[]>(initialDays);
  const [isPending, startTransition] = useTransition();

  // Check if form has unsaved modifications
  const isDirty = useMemo(() => {
    return JSON.stringify(days) !== JSON.stringify(initialDays);
  }, [days, initialDays]);

  // Validation: Check for any enabled day with invalid time (start >= end)
  const validationErrors = useMemo(() => {
    const errors: Record<DayOfWeek, string | null> = {
      MONDAY: null,
      TUESDAY: null,
      WEDNESDAY: null,
      THURSDAY: null,
      FRIDAY: null,
      SATURDAY: null,
      SUNDAY: null,
    };

    for (const d of days) {
      if (d.is_available) {
        if (!d.start_time || !d.end_time) {
          errors[d.day_of_week] = "Start and end times are required.";
        } else if (d.start_time >= d.end_time) {
          errors[d.day_of_week] = "Start time must be before end time.";
        }
      }
    }

    return errors;
  }, [days]);

  const hasErrors = useMemo(() => {
    return Object.values(validationErrors).some((err) => err !== null);
  }, [validationErrors]);

  const activeDaysCount = useMemo(() => {
    return days.filter((d) => d.is_available).length;
  }, [days]);

  // Handle toggling day availability
  const handleToggleDay = (dayKey: DayOfWeek, checked: boolean) => {
    setDays((prev) =>
      prev.map((item) =>
        item.day_of_week === dayKey
          ? { ...item, is_available: checked }
          : item,
      ),
    );
  };

  // Handle time updates
  const handleTimeChange = (
    dayKey: DayOfWeek,
    field: "start_time" | "end_time",
    val: string,
  ) => {
    setDays((prev) =>
      prev.map((item) =>
        item.day_of_week === dayKey ? { ...item, [field]: val } : item,
      ),
    );
  };

  // Quick Preset: Standard Weekdays (Mon-Fri 09:00 - 17:00)
  const handleSetStandardWeekdays = () => {
    setDays((prev) =>
      prev.map((item) => {
        const isWeekend =
          item.day_of_week === "SATURDAY" || item.day_of_week === "SUNDAY";
        return {
          ...item,
          is_available: !isWeekend,
          start_time: "09:00",
          end_time: "17:00",
        };
      }),
    );
    toast.info("Applied Monday – Friday (9:00 AM – 5:00 PM) schedule.");
  };

  // Quick Action: Copy Monday hours to all active days
  const handleCopyMondayToActive = () => {
    const monday = days.find((d) => d.day_of_week === "MONDAY");
    if (!monday) return;

    setDays((prev) =>
      prev.map((item) => {
        if (item.is_available && item.day_of_week !== "MONDAY") {
          return {
            ...item,
            start_time: monday.start_time,
            end_time: monday.end_time,
          };
        }
        return item;
      }),
    );
    toast.info("Copied Monday hours to all active days.");
  };

  // Revert all changes
  const handleReset = () => {
    setDays(initialDays);
    toast.info("Schedule reset to saved settings.");
  };

  // Submit and save to database
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (hasErrors) {
      toast.error("Please fix invalid working hours before saving.");
      return;
    }

    startTransition(async () => {
      const res = await fetch("/api/availability", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days }),
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        toast.error(result.error ?? "Failed to save availability.");
        return;
      }

      toast.success("Working hours and availability updated successfully!");
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Quick Action Presets */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/40 p-2 text-xs">
        <span className="font-semibold text-muted-foreground mr-1 flex items-center gap-1">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          Presets:
        </span>
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={handleSetStandardWeekdays}
          className="text-xs font-normal"
        >
          <CalendarDays className="h-3 w-3 mr-1" />
          Mon – Fri (9 AM – 5 PM)
        </Button>
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={handleCopyMondayToActive}
          className="text-xs font-normal"
        >
          <Copy className="h-3 w-3 mr-1" />
          Copy Mon to Active
        </Button>
        <div className="ml-auto flex items-center text-xs text-muted-foreground">
          <span className="font-medium text-foreground mr-1">
            {activeDaysCount}
          </span>
          of 7 days active
        </div>
      </div>

      {/* Days Schedule List */}
      <div className="divide-y rounded-lg border bg-background">
        {DAYS_OF_WEEK.map((dayKey) => {
          const item = days.find((d) => d.day_of_week === dayKey)!;
          const error = validationErrors[dayKey];
          const duration =
            item.is_available && !error
              ? getDurationLabel(item.start_time, item.end_time)
              : "";

          return (
            <div
              key={dayKey}
              className={`p-3.5 transition-colors ${
                item.is_available
                  ? "bg-background"
                  : "bg-muted/15 opacity-75 hover:opacity-100"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Left: Switch + Day Name */}
                <div className="flex items-center gap-3">
                  <Switch
                    checked={item.is_available}
                    onCheckedChange={(checked) =>
                      handleToggleDay(dayKey, checked)
                    }
                    aria-label={`Toggle ${DAY_LABELS[dayKey]}`}
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          item.is_available
                            ? "text-foreground"
                            : "text-muted-foreground"
                        }`}
                      >
                        {DAY_LABELS[dayKey]}
                      </span>
                      {item.is_available ? (
                        <Badge variant="success">Active</Badge>
                      ) : (
                        <Badge variant="outline">Off</Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Time Selectors or Unavailable State */}
                <div className="flex items-center gap-2">
                  {item.is_available ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                          type="time"
                          value={item.start_time}
                          onChange={(e) =>
                            handleTimeChange(
                              dayKey,
                              "start_time",
                              e.target.value,
                            )
                          }
                          className={`h-8 w-[105px] px-2 text-xs ${
                            error ? "border-destructive focus-visible:ring-destructive" : ""
                          }`}
                          aria-label={`${DAY_LABELS[dayKey]} start time`}
                        />
                      </div>

                      <span className="text-xs text-muted-foreground font-medium">
                        to
                      </span>

                      <Input
                        type="time"
                        value={item.end_time}
                        onChange={(e) =>
                          handleTimeChange(dayKey, "end_time", e.target.value)
                        }
                        className={`h-8 w-[105px] px-2 text-xs ${
                          error ? "border-destructive focus-visible:ring-destructive" : ""
                        }`}
                        aria-label={`${DAY_LABELS[dayKey]} end time`}
                      />

                      {duration && (
                        <span className="text-[11px] font-medium text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded">
                          {duration}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs italic text-muted-foreground">
                      Not available for consultations
                    </span>
                  )}
                </div>
              </div>

              {/* Inline Validation Error */}
              {item.is_available && error && (
                <p className="mt-1.5 text-xs text-destructive font-medium pl-11">
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Form Action Controls */}
      <div className="flex items-center justify-between pt-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleReset}
          disabled={!isDirty || isPending}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5 mr-1" />
          Reset Changes
        </Button>

        <Button
          type="submit"
          size="sm"
          disabled={!isDirty || hasErrors || isPending}
          className="gap-1.5"
        >
          {isPending && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
          Save Availability
        </Button>
      </div>
    </form>
  );
}
