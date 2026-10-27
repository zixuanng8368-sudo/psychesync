"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Video,
  Building2,
  Clock,
  User,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTime, formatFullName } from "@/util/formatter";
import { AppointmentItem } from "@/type/appointment";
import { AppointmentAnalytics } from "./appointment-analytics";
import { AppointmentAgendaView } from "./appointment-agenda-view";

type ViewMode = "1-day" | "3-day" | "1-week";

interface AppointmentCalendarProps {
  initialAppointments: AppointmentItem[];
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 60; // 60px per hour -> 1px = 1 minute

function formatHour(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseMinutes(timeStr?: string | null): number {
  if (!timeStr) return 0;
  const clean = timeStr.includes("T") ? timeStr.split("T")[1] : timeStr;
  const [h, m] = clean.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function AppointmentCalendar({
  initialAppointments,
}: Readonly<AppointmentCalendarProps>) {
  const router = useRouter();
  type MainTab = "calendar" | "agenda";
  const [mainTab, setMainTab] = useState<MainTab>("calendar");
  const [viewMode, setViewMode] = useState<ViewMode>("1-week");
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to morning (~08:00) on mount
  useEffect(() => {
    if (scrollContainerRef.current) {
      // scroll to 8:00 AM (8 * 60 = 480px)
      scrollContainerRef.current.scrollTop = 8 * HOUR_HEIGHT - 20;
    }
  }, []);

  // Compute days array based on viewMode and currentDate
  const visibleDays = useMemo(() => {
    const days: Date[] = [];
    if (viewMode === "1-day") {
      days.push(new Date(currentDate));
    } else if (viewMode === "3-day") {
      for (let i = 0; i < 3; i++) {
        const d = new Date(currentDate);
        d.setDate(currentDate.getDate() + i);
        days.push(d);
      }
    } else {
      // 1-week: Monday to Sunday
      const dayOfWeek = (currentDate.getDay() + 6) % 7; // 0 = Mon, 6 = Sun
      const monday = new Date(currentDate);
      monday.setDate(currentDate.getDate() - dayOfWeek);
      for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        days.push(d);
      }
    }
    return days;
  }, [viewMode, currentDate]);

  // Date range label
  const dateRangeLabel = useMemo(() => {
    if (visibleDays.length === 0) return "";
    const options: Intl.DateTimeFormatOptions = {
      month: "short",
      day: "numeric",
      year: "numeric",
    };
    if (visibleDays.length === 1) {
      return visibleDays[0].toLocaleDateString("en-US", {
        weekday: "long",
        ...options,
      });
    }
    const first = visibleDays[0].toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    const last = visibleDays[visibleDays.length - 1].toLocaleDateString(
      "en-US",
      options,
    );
    return `${first} – ${last}`;
  }, [visibleDays]);

  // Filter appointments for visible days to power dynamic charts
  const visibleDayStrings = useMemo(() => {
    return new Set(visibleDays.map((d) => toLocalDateString(d)));
  }, [visibleDays]);

  const filteredAppointments = useMemo(() => {
    return initialAppointments.filter((a) =>
      visibleDayStrings.has(a.appointment_date),
    );
  }, [initialAppointments, visibleDayStrings]);

  // Navigation handlers
  const handlePrev = () => {
    const d = new Date(currentDate);
    const step = viewMode === "1-day" ? 1 : viewMode === "3-day" ? 3 : 7;
    d.setDate(d.getDate() - step);
    setCurrentDate(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    const step = viewMode === "1-day" ? 1 : viewMode === "3-day" ? 3 : 7;
    d.setDate(d.getDate() + step);
    setCurrentDate(d);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Live current time indicator
  const now = new Date();
  const todayStr = toLocalDateString(now);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  return (
    <div className="w-full flex flex-col gap-4">
      {/* 1. View Switcher Tabs (Calendar vs Agenda) */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-xl border">
          <button
            type="button"
            onClick={() => setMainTab("calendar")}
            className={`flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              mainTab === "calendar"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarIcon className="h-3.5 w-3.5" />
            <span>Calendar Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setMainTab("agenda")}
            className={`flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              mainTab === "agenda"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Agenda View</span>
            {initialAppointments.length > 0 && (
              <span className="ml-0.5 rounded-full bg-primary/10 text-primary px-1.5 py-0.2 text-[10px] font-bold">
                {initialAppointments.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {mainTab === "agenda" ? (
        <AppointmentAgendaView appointments={initialAppointments} />
      ) : (
        <>
          {/* 2. Calendar Controls Header */}
          <div className="rounded-xl border bg-card p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Left: Date Navigation */}
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleToday}
            className="text-xs font-semibold"
          >
            Today
          </Button>
          <div className="flex items-center">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={handlePrev}
              aria-label="Previous date period"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={handleNext}
              aria-label="Next date period"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center gap-2 ml-1">
            <CalendarIcon className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold tracking-tight">
              {dateRangeLabel}
            </span>
          </div>
        </div>

        {/* Right: View Mode Toggle */}
        <div className="flex items-center bg-muted/60 p-1 rounded-lg border">
          <button
            type="button"
            onClick={() => setViewMode("1-day")}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
              viewMode === "1-day"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            1-Day
          </button>
          <button
            type="button"
            onClick={() => setViewMode("3-day")}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
              viewMode === "3-day"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            3-Day
          </button>
          <button
            type="button"
            onClick={() => setViewMode("1-week")}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
              viewMode === "1-week"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            1-Week
          </button>
        </div>
      </div>

      {/* 3. Full 24-Hour Scrollable Calendar Grid */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden flex flex-col">
        {/* 24-Hour Scrollable Timeline Grid with Sticky Aligned Header */}
        <div
          ref={scrollContainerRef}
          className="relative max-h-[640px] overflow-y-auto overflow-x-hidden"
          style={{ height: "640px" }}
        >
          {/* Day Column Headers (Sticky Top Inside Scroll Container for 100% Pixel Alignment) */}
          <div className="sticky top-0 z-30 flex border-b bg-card/95 backdrop-blur-xs shadow-xs">
            {/* Time gutter header spacer */}
            <div className="w-16 sm:w-20 shrink-0 border-r bg-muted/30 py-3 text-center text-xs font-semibold text-muted-foreground">
              Time
            </div>

            {/* Days */}
            <div className="flex flex-1 divide-x">
              {visibleDays.map((date) => {
                const dateStr = toLocalDateString(date);
                const isToday = dateStr === todayStr;
                const weekday = date.toLocaleDateString("en-US", {
                  weekday: "short",
                });
                const dayNum = date.getDate();

                return (
                  <div
                    key={dateStr}
                    className={`flex-1 py-3 px-2 text-center transition-colors ${
                      isToday ? "bg-primary/5" : "bg-muted/10"
                    }`}
                  >
                    <div className="text-xs font-medium text-muted-foreground">
                      {weekday}
                    </div>
                    <div
                      className={`inline-flex items-center justify-center mt-0.5 text-sm font-bold h-7 w-7 rounded-full ${
                        isToday
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground"
                      }`}
                    >
                      {dayNum}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            className="relative flex"
            style={{ height: `${24 * HOUR_HEIGHT}px` }}
          >
            {/* Time Column Gutter */}
            <div className="w-16 sm:w-20 shrink-0 border-r bg-muted/10 select-none box-border">
              {HOURS.map((hour) => (
                <div
                  key={`gutter-${hour}`}
                  className="relative border-b border-muted/50 text-[11px] text-muted-foreground font-medium text-right pr-2.5 pt-1.5 box-border select-none"
                  style={{ height: `${HOUR_HEIGHT}px` }}
                >
                  {formatHour(hour)}
                </div>
              ))}
            </div>

            {/* Days Columns & Grid Lines */}
            <div className="flex flex-1 divide-x relative">
              {visibleDays.map((date) => {
                const dateStr = toLocalDateString(date);
                const isToday = dateStr === todayStr;
                const dayAppointments = initialAppointments.filter(
                  (a) => a.appointment_date === dateStr,
                );

                return (
                  <div
                    key={`col-${dateStr}`}
                    className={`flex-1 relative ${isToday ? "bg-primary/[0.02]" : ""}`}
                  >
                    {/* Hourly background grid lines */}
                    {HOURS.map((hour) => (
                      <div
                        key={`line-${dateStr}-${hour}`}
                        className="border-b border-muted/50 box-border"
                        style={{ height: `${HOUR_HEIGHT}px` }}
                      />
                    ))}

                    {/* Live Current Time Line (if column is today) */}
                    {isToday && (
                      <div
                        className="absolute left-0 right-0 z-20 flex items-center pointer-events-none"
                        style={{ top: `${currentMinutes}px` }}
                      >
                        <div className="h-2 w-2 rounded-full bg-red-500 -ml-1 ring-2 ring-background" />
                        <div className="flex-1 h-[2px] bg-red-500" />
                      </div>
                    )}

                    {/* Appointment Event Blocks */}
                    {dayAppointments.map((appt) => {
                      const startMins = parseMinutes(appt.start_time);
                      const endMins = parseMinutes(appt.end_time);
                      const durationMins = Math.max(30, endMins - startMins);
                      const topPx = startMins;
                      const heightPx = durationMins;

                      // Status styles
                      const isCancelled =
                        appt.appointment_status === "CANCEL" ||
                        appt.appointment_status === "REJECTED";
                      const isCompleted = appt.appointment_status === "COMPLETED";
                      const isNoShow =
                        appt.appointment_status === "NO_SHOW" ||
                        appt.appointment_status === "NO SHOW";

                      let statusBadgeBg =
                        "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800";
                      let cardStyle =
                        "bg-blue-500/10 border-blue-500/60 hover:border-blue-600 hover:bg-blue-500/15";

                      if (isCompleted) {
                        statusBadgeBg =
                          "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800";
                        cardStyle =
                          "bg-emerald-500/10 border-emerald-500/60 hover:border-emerald-600 hover:bg-emerald-500/15";
                      } else if (isNoShow) {
                        statusBadgeBg =
                          "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800";
                        cardStyle =
                          "bg-amber-500/10 border-amber-500/60 hover:border-amber-600 hover:bg-amber-500/15";
                      } else if (isCancelled) {
                        statusBadgeBg =
                          "bg-red-100 text-red-800 border-red-300 dark:bg-red-950/70 dark:text-red-300 dark:border-red-800";
                        cardStyle =
                          "bg-red-500/10 border-red-500/60 opacity-60 hover:opacity-100";
                      }

                      const clientName = formatFullName(
                        appt.client?.first_name,
                        appt.client?.middle_name,
                        appt.client?.last_name,
                      );

                      const isOnline =
                        appt.service_mode?.service_method === "ONLINE";

                      return (
                        <div
                          key={appt.id}
                          onClick={() =>
                            router.push(`/dashboard/appointment/${appt.id}`)
                          }
                          className={`absolute left-1 right-1 rounded-lg border p-1.5 cursor-pointer shadow-xs transition-all overflow-hidden z-10 flex flex-col justify-between ${cardStyle}`}
                          style={{
                            top: `${topPx}px`,
                            height: `${heightPx}px`,
                          }}
                          role="button"
                          tabIndex={0}
                          title={`Click to view appointment with ${clientName}`}
                        >
                          {/* Top: Time & Mode */}
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-semibold text-foreground truncate flex items-center gap-1">
                              <Clock className="h-2.5 w-2.5 text-muted-foreground shrink-0" />
                              {formatTime(appt.start_time)}
                            </span>
                            {isOnline ? (
                              <Video className="h-3 w-3 text-violet-500 shrink-0" />
                            ) : (
                              <Building2 className="h-3 w-3 text-cyan-500 shrink-0" />
                            )}
                          </div>

                          {/* Middle: Client Name */}
                          <div className="font-semibold text-xs text-foreground truncate flex items-center gap-1">
                            <User className="h-3 w-3 shrink-0 text-muted-foreground" />
                            <span className="truncate">{clientName}</span>
                          </div>

                          {/* Bottom: Service & Status (if height permits) */}
                          {heightPx >= 48 && (
                            <div className="flex items-center justify-between gap-1 text-[10px] mt-0.5">
                              <span className="truncate text-muted-foreground">
                                {appt.service?.service_name}
                              </span>
                              <span
                                className={`px-1 py-0.2 rounded border text-[9px] font-semibold shrink-0 ${statusBadgeBg}`}
                              >
                                {appt.appointment_status}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  )}
    </div>
  );
}
