import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function AppointmentCalendarSkeleton() {
  const now = new Date();
  const dayOfWeek = (now.getDay() + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOfWeek);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return {
      dayName: d.toLocaleDateString("en-US", { weekday: "short" }),
      dateNum: d.getDate(),
      isToday: d.toDateString() === now.toDateString(),
    };
  });

  const firstDate = monday.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const lastDate = sunday.toLocaleDateString("en-US", {
    month: sunday.getMonth() === monday.getMonth() ? undefined : "short",
    day: "numeric",
    year: "numeric",
  });
  const dateRangeStr = `${firstDate} – ${lastDate}`;

  return (
    <div className="w-full flex flex-col gap-4">
      {/* 1. View Switcher Tabs (Calendar vs Agenda) - Real UI */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-xl border border-border">
          <button
            type="button"
            disabled
            className="flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-lg bg-background text-foreground shadow-xs"
          >
            <CalendarIcon className="h-3.5 w-3.5" />
            <span>Calendar Grid</span>
          </button>
          <button
            type="button"
            disabled
            className="flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-lg text-muted-foreground"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Agenda View</span>
          </button>
        </div>
      </div>

      {/* 2. Calendar Controls Header - Real UI */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Left: Date Navigation */}
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled
            className="text-xs font-semibold"
          >
            Today
          </Button>
          <div className="flex items-center">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled
              className="h-8 w-8 text-muted-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled
              className="h-8 w-8 text-muted-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center gap-2 ml-1">
            <CalendarIcon className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold tracking-tight text-foreground">
              {dateRangeStr}
            </span>
          </div>
        </div>

        {/* Right: View Mode Toggle */}
        <div className="flex items-center bg-muted/60 p-1 rounded-lg border border-border text-xs">
          <button
            type="button"
            disabled
            className="px-3 py-1 font-medium rounded-md text-muted-foreground"
          >
            1-Day
          </button>
          <button
            type="button"
            disabled
            className="px-3 py-1 font-medium text-muted-foreground"
          >
            3-Day
          </button>
          <button
            type="button"
            disabled
            className="px-3 py-1 font-medium rounded-md bg-background text-foreground shadow-xs"
          >
            1-Week
          </button>
        </div>
      </div>

      {/* 3. Calendar Grid - Header Real, Cell Appointments Pulsing */}
      <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden flex flex-col h-[680px]">
        {/* Days Header Row */}
        <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-border bg-muted/30">
          <div className="p-3 text-xs font-semibold text-muted-foreground text-center border-r border-border">
            Time
          </div>
          {days.map((d, i) => (
            <div
              key={i}
              className={`p-2.5 text-center border-r border-border last:border-r-0 ${
                d.isToday ? "bg-primary/5" : ""
              }`}
            >
              <div className="text-xs font-medium text-muted-foreground">
                {d.dayName}
              </div>
              <div
                className={`text-sm font-bold mt-0.5 inline-flex items-center justify-center w-7 h-7 rounded-full ${
                  d.isToday ? "bg-foreground text-background" : "text-foreground"
                }`}
              >
                {d.dateNum}
              </div>
            </div>
          ))}
        </div>

        {/* Time Grid Scroll Area with Skeletons */}
        <div className="flex-1 overflow-hidden divide-y divide-border/40 animate-pulse">
          {["8 AM", "9 AM", "10 AM", "11 AM", "12 PM", "1 PM", "2 PM", "3 PM", "4 PM", "5 PM"].map(
            (hour, rowIdx) => (
              <div
                key={hour}
                className="grid grid-cols-[60px_repeat(7,1fr)] h-16 items-center"
              >
                <div className="text-[11px] text-muted-foreground font-medium text-center pr-2 border-r border-border h-full flex items-center justify-center">
                  {hour}
                </div>
                {Array.from({ length: 7 }).map((_, colIdx) => (
                  <div
                    key={colIdx}
                    className="h-full border-r border-border/30 last:border-r-0 p-1.5 flex items-center"
                  >
                    {rowIdx === 0 && colIdx === 0 ? (
                      <Skeleton className="h-12 w-full rounded-lg bg-emerald-500/10 border border-emerald-500/20" />
                    ) : rowIdx === 1 && colIdx === 1 ? (
                      <Skeleton className="h-12 w-full rounded-lg bg-rose-500/10 border border-rose-500/20" />
                    ) : rowIdx === 2 && colIdx === 3 ? (
                      <Skeleton className="h-12 w-full rounded-lg bg-blue-500/10 border border-blue-500/20" />
                    ) : null}
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export function AppointmentCalendarPageSkeleton() {
  return (
    <div className="w-full flex flex-col p-6 space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">Appointments</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          View your clinical schedule, consultations, and appointment analytics.
        </p>
      </div>
      <AppointmentCalendarSkeleton />
    </div>
  );
}

export function AppointmentDetailSkeleton() {
  return (
    <div className="w-full flex flex-col p-6 space-y-6 max-w-6xl mx-auto animate-pulse">
      <div className="space-y-3">
        <Skeleton className="h-4 w-36" />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-28 rounded-md" />
            <Skeleton className="h-9 w-32 rounded-md" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-xs">
            <Skeleton className="h-5 w-36" />
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-4 w-4 rounded-full" />
                <Skeleton className="h-4 w-40" />
              </div>
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-4 w-4 rounded-full" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="rounded-xl border border-border bg-card p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="space-y-1">
                <Skeleton className="h-6 w-44" />
                <Skeleton className="h-3.5 w-64" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppointmentBookingSkeleton() {
  return (
    <div className="w-full flex flex-col p-6 max-w-4xl mx-auto space-y-6 animate-pulse">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">Book an Appointment</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Select a service, practitioner, and your preferred schedule.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 space-y-6 shadow-xs">
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
      </div>
    </div>
  );
}

export function AppointmentsPortalPageSkeleton() {
  return (
    <div className="w-full flex flex-col p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight">Your Appointments</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your therapy sessions, consultations, and review feedback.
          </p>
        </div>
        <Skeleton className="h-10 w-44 rounded-md" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-col justify-between w-full h-72 rounded-xl border border-border bg-card p-5 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-9 w-full rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
