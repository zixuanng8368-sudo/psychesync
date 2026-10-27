"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  Clock,
  Video,
  Building2,
  User,
  Search,
  Filter,
  ExternalLink,
  ChevronRight,
  Briefcase,
  AlertCircle,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  formatDate,
  formatTime,
  formatFullName,
  formatPrice,
} from "@/util/formatter";
import { AppointmentItem } from "@/type/appointment";

interface AppointmentAgendaViewProps {
  appointments: AppointmentItem[];
}

type StatusFilter = "ALL" | "UPCOMING" | "COMPLETED" | "CANCELLED";
type ModeFilter = "ALL" | "ONLINE" | "PHYSICAL";

export function AppointmentAgendaView({
  appointments,
}: Readonly<AppointmentAgendaViewProps>) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("UPCOMING");
  const [modeFilter, setModeFilter] = useState<ModeFilter>("ALL");

  const todayStr = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }, []);

  // Filter appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter((appt) => {
      // Search filter
      const clientName = formatFullName(
        appt.client?.first_name,
        appt.client?.last_name,
      ).toLowerCase();
      const serviceName = (appt.service?.service_name ?? "").toLowerCase();
      const query = searchQuery.toLowerCase().trim();

      if (query && !clientName.includes(query) && !serviceName.includes(query)) {
        return false;
      }

      // Status filter
      const isCancelled =
        appt.appointment_status === "CANCEL" ||
        appt.appointment_status === "REJECTED";
      const isCompleted = appt.appointment_status === "COMPLETED";
      const isNoShow =
        appt.appointment_status === "NO_SHOW" ||
        appt.appointment_status === "NO SHOW";

      if (statusFilter === "UPCOMING") {
        if (isCancelled || isCompleted || isNoShow) return false;
      } else if (statusFilter === "COMPLETED") {
        if (!isCompleted) return false;
      } else if (statusFilter === "CANCELLED") {
        if (!isCancelled && !isNoShow) return false;
      }

      // Mode filter
      const isOnline =
        appt.service_mode?.service_method?.toUpperCase() === "ONLINE";
      if (modeFilter === "ONLINE" && !isOnline) return false;
      if (modeFilter === "PHYSICAL" && isOnline) return false;

      return true;
    });
  }, [appointments, searchQuery, statusFilter, modeFilter]);

  // Group appointments by date
  const groupedAppointments = useMemo(() => {
    // Sort chronologically
    const sorted = [...filteredAppointments].sort((a, b) => {
      if (a.appointment_date !== b.appointment_date) {
        return a.appointment_date.localeCompare(b.appointment_date);
      }
      return a.start_time.localeCompare(b.start_time);
    });

    const groups: { dateStr: string; items: AppointmentItem[] }[] = [];
    sorted.forEach((item) => {
      const existing = groups.find((g) => g.dateStr === item.appointment_date);
      if (existing) {
        existing.items.push(item);
      } else {
        groups.push({ dateStr: item.appointment_date, items: [item] });
      }
    });

    return groups;
  }, [filteredAppointments]);

  // Stats counters
  const counts = useMemo(() => {
    const upcoming = appointments.filter(
      (a) =>
        a.appointment_status !== "CANCEL" &&
        a.appointment_status !== "COMPLETED" &&
        a.appointment_status !== "NO_SHOW" &&
        a.appointment_status !== "REJECTED",
    ).length;

    const completed = appointments.filter(
      (a) => a.appointment_status === "COMPLETED",
    ).length;

    const cancelled = appointments.filter(
      (a) =>
        a.appointment_status === "CANCEL" ||
        a.appointment_status === "REJECTED" ||
        a.appointment_status === "NO_SHOW",
    ).length;

    return {
      all: appointments.length,
      upcoming,
      completed,
      cancelled,
    };
  }, [appointments]);

  return (
    <div className="w-full flex flex-col gap-5">
      {/* Search & Filter Controls */}
      <div className="rounded-xl border bg-card p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by client or service name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-xs bg-background"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Segmented Control */}
          <div className="flex items-center bg-muted/60 p-1 rounded-lg border text-xs">
            <button
              type="button"
              onClick={() => setStatusFilter("UPCOMING")}
              className={`px-3 py-1 rounded-md font-medium transition-all ${
                statusFilter === "UPCOMING"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Upcoming ({counts.upcoming})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("COMPLETED")}
              className={`px-3 py-1 rounded-md font-medium transition-all ${
                statusFilter === "COMPLETED"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Completed ({counts.completed})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("CANCELLED")}
              className={`px-3 py-1 rounded-md font-medium transition-all ${
                statusFilter === "CANCELLED"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Cancelled / No Show ({counts.cancelled})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("ALL")}
              className={`px-3 py-1 rounded-md font-medium transition-all ${
                statusFilter === "ALL"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All ({counts.all})
            </button>
          </div>

          {/* Mode Selector */}
          <div className="flex items-center bg-muted/60 p-1 rounded-lg border text-xs">
            <button
              type="button"
              onClick={() => setModeFilter("ALL")}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                modeFilter === "ALL"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All Modes
            </button>
            <button
              type="button"
              onClick={() => setModeFilter("ONLINE")}
              className={`px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1 ${
                modeFilter === "ONLINE"
                  ? "bg-background text-sky-600 dark:text-sky-400 shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Video className="h-3 w-3" />
              <span>Online</span>
            </button>
            <button
              type="button"
              onClick={() => setModeFilter("PHYSICAL")}
              className={`px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1 ${
                modeFilter === "PHYSICAL"
                  ? "bg-background text-amber-600 dark:text-amber-400 shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Building2 className="h-3 w-3" />
              <span>In-Clinic</span>
            </button>
          </div>
        </div>
      </div>

      {/* Agenda Timeline List */}
      {groupedAppointments.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center flex flex-col items-center justify-center gap-3">
          <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
            <CalendarIcon className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              No appointments found
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm">
              {searchQuery
                ? `No consultation matching "${searchQuery}" under the selected filters.`
                : "There are no appointments scheduled for this filter view."}
            </p>
          </div>
          {(searchQuery || statusFilter !== "ALL" || modeFilter !== "ALL") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
                setModeFilter("ALL");
              }}
              className="text-xs mt-2"
            >
              Reset all filters
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {groupedAppointments.map((group) => {
            const isToday = group.dateStr === todayStr;
            const groupDate = new Date(`${group.dateStr}T00:00:00`);
            const formattedDateHeader = groupDate.toLocaleDateString("en-US", {
              weekday: "long",
              month: "short",
              day: "numeric",
              year: "numeric",
            });

            return (
              <div key={group.dateStr} className="space-y-3">
                {/* Date Section Header */}
                <div className="flex items-center gap-2.5 px-1">
                  <div className="h-2 w-2 rounded-full bg-muted-foreground/50" />
                  <h3 className="text-sm font-bold tracking-tight text-foreground">
                    {formattedDateHeader}
                  </h3>
                  {isToday && (
                    <span className="rounded-full bg-muted border px-2 py-0.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Today
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground ml-auto">
                    {group.items.length}{" "}
                    {group.items.length === 1 ? "session" : "sessions"}
                  </span>
                </div>

                {/* Appointment Cards in this Date */}
                <div className="grid grid-cols-1 gap-3">
                  {group.items.map((appt) => {
                    const isOnline =
                      appt.service_mode?.service_method?.toUpperCase() === "ONLINE";
                    const clientName = formatFullName(
                      appt.client?.first_name,
                      appt.client?.last_name,
                    );
                    const isCancelled =
                      appt.appointment_status === "CANCEL" ||
                      appt.appointment_status === "REJECTED";
                    const isCompleted =
                      appt.appointment_status === "COMPLETED";
                    const isNoShow =
                      appt.appointment_status === "NO_SHOW" ||
                      appt.appointment_status === "NO SHOW";

                    return (
                      <div
                        key={appt.id}
                        className="rounded-xl border border-border bg-card p-4.5 transition-all shadow-xs hover:border-primary/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                      >
                        {/* Left: Time & Client Details */}
                        <div className="flex items-start gap-4 flex-1">
                          {/* Time Chip */}
                          <div className="flex flex-col items-center justify-center rounded-lg bg-muted/50 border px-3 py-2 shrink-0 min-w-[90px] text-center">
                            <span className="text-xs font-bold text-foreground">
                              {formatTime(appt.start_time)}
                            </span>
                            <span className="text-[10px] text-muted-foreground mt-0.5">
                              to {formatTime(appt.end_time)}
                            </span>
                            {appt.service?.duration && (
                              <span className="text-[9px] font-semibold text-muted-foreground/80 mt-1">
                                {appt.service.duration} mins
                              </span>
                            )}
                          </div>

                          {/* Client & Service Info */}
                          <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {/* Client Link */}
                              {appt.client?.id ? (
                                <Link
                                  href={`/dashboard/client/${appt.client.id}`}
                                  className="font-bold text-sm text-foreground hover:text-primary transition-colors flex items-center gap-1.5"
                                >
                                  <Avatar className="h-5 w-5">
                                    <AvatarImage src={appt.client?.image ?? undefined} />
                                    <AvatarFallback className="text-[10px]">
                                      {clientName.slice(0, 2).toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span>{clientName}</span>
                                </Link>
                              ) : (
                                <span className="font-bold text-sm text-foreground">
                                  {clientName}
                                </span>
                              )}

                              {/* Status Badge */}
                              {isCompleted && (
                                <span className="inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                                  <CheckCircle className="h-3 w-3" />
                                  Completed
                                </span>
                              )}
                              {isNoShow && (
                                <span className="inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                                  <AlertTriangle className="h-3 w-3" />
                                  No Show
                                </span>
                              )}
                              {isCancelled && (
                                <span className="inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-semibold bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20">
                                  <XCircle className="h-3 w-3" />
                                  Cancelled
                                </span>
                              )}
                              {!isCompleted && !isNoShow && !isCancelled && (
                                <span className="inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20">
                                  ● Confirmed
                                </span>
                              )}
                            </div>

                            {/* Service and Mode */}
                            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                              <span className="font-medium text-foreground">
                                {appt.service?.service_name ?? "Clinical Consultation"}
                              </span>
                              <span className="flex items-center gap-1">
                                {isOnline ? (
                                  <>
                                    <Video className="h-3.5 w-3.5 text-sky-500" />
                                    <span className="text-sky-600 dark:text-sky-400 font-medium">
                                      Telehealth (In-App)
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Building2 className="h-3.5 w-3.5 text-amber-500" />
                                    <span>In-Clinic Session</span>
                                  </>
                                )}
                              </span>
                              {appt.service?.price !== undefined && (
                                <span>• {formatPrice(appt.service.price)}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: Action Buttons */}
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 self-end sm:self-center">
                          {/* Online Call Button */}
                          {isOnline && !isCancelled && !isCompleted && (
                            <Button
                              size="sm"
                              asChild
                              className="bg-sky-600 hover:bg-sky-700 text-white text-xs gap-1.5 h-8 font-semibold shadow-xs"
                            >
                              <Link href={`/dashboard/appointment/${appt.id}/call`}>
                                <Video className="h-3.5 w-3.5" />
                                <span>Join Telehealth</span>
                              </Link>
                            </Button>
                          )}

                          {/* Details & Notes Button */}
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="text-xs gap-1.5 h-8 font-medium hover:border-primary/50"
                          >
                            <Link href={`/dashboard/appointment/${appt.id}`}>
                              <span>Details & Notes</span>
                              <ExternalLink className="h-3 w-3 text-muted-foreground" />
                            </Link>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
