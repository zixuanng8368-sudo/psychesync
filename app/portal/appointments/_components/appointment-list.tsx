"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { AppointmentCard } from "./appointment-card";
import { EmptyAppointmentState } from "./empty-appointment-state";
import { AppointmentItem } from "@/type/appointment";
import { Filter, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type TabKey = "upcoming" | "completed" | "cancelled" | "all";
type ModeFilter = "all" | "PHYSICAL" | "ONLINE";

interface AppointmentListProps {
  appointments: AppointmentItem[];
}

export function AppointmentList({
  appointments,
}: Readonly<AppointmentListProps>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Parse state from URL searchParams
  const urlSearch = searchParams.get("search") || "";
  const urlStatus = (searchParams.get("status") as TabKey) || "upcoming";
  const urlMode = (searchParams.get("mode") as ModeFilter) || "all";
  const feedbackAppointmentId = searchParams.get("feedbackAppointmentId");

  // Local state for immediate typing responsiveness
  const [searchQuery, setSearchQuery] = useState(urlSearch);

  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  if (urlSearch !== prevUrlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchQuery(urlSearch);
  }

  // Helper to update URL search parameters
  const updateUrl = useCallback(
    (paramsToUpdate: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(paramsToUpdate)) {
        if (!val || (key === "mode" && val === "all") || (key === "status" && val === "upcoming")) {
          params.delete(key);
        } else {
          params.set(key, val);
        }
      }
      const queryString = params.toString();
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams],
  );

  // Debounce search typing sync to URL
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery !== urlSearch) {
        updateUrl({ search: searchQuery.trim() ? searchQuery.trim() : null });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, urlSearch, updateUrl]);

  // Categorize appointments by status
  const { upcoming, completed, cancelled } = useMemo(() => {
    const now = new Date();
    const up: AppointmentItem[] = [];
    const comp: AppointmentItem[] = [];
    const canc: AppointmentItem[] = [];

    for (const a of appointments) {
      if (a.appointment_status === "CANCEL" || a.appointment_status === "REJECTED") {
        canc.push(a);
        continue;
      }

      if (
        a.appointment_status === "COMPLETED" ||
        a.appointment_status === "NO_SHOW" ||
        a.appointment_status === "NO SHOW"
      ) {
        comp.push(a);
        continue;
      }

      // If CONFIRMED, check if date/time is in the future vs past
      const sessionDateTime = new Date(
        `${a.appointment_date}T${a.start_time.slice(0, 5)}:00`,
      );

      if (sessionDateTime >= now) {
        up.push(a);
      } else {
        comp.push(a); // past session
      }
    }

    return { upcoming: up, completed: comp, cancelled: canc };
  }, [appointments]);

  // Mode breakdown counts
  const physicalCount = useMemo(
    () => appointments.filter((a) => a.service_mode?.service_method === "PHYSICAL").length,
    [appointments],
  );
  const onlineCount = useMemo(
    () => appointments.filter((a) => a.service_mode?.service_method === "ONLINE").length,
    [appointments],
  );

  // Tab definitions
  const statusTabs: {
    key: TabKey;
    label: string;
    count: number;
  }[] = [
    {
      key: "upcoming",
      label: "Upcoming",
      count: upcoming.length,
    },
    {
      key: "completed",
      label: "Completed & Past",
      count: completed.length,
    },
    {
      key: "cancelled",
      label: "Cancelled",
      count: cancelled.length,
    },
    {
      key: "all",
      label: "All Appointments",
      count: appointments.length,
    },
  ];

  // Filter list by status, mode, and search query
  const displayedAppointments = useMemo(() => {
    // 1. Filter by status
    let baseList: AppointmentItem[];
    switch (urlStatus) {
      case "completed":
        baseList = completed;
        break;
      case "cancelled":
        baseList = cancelled;
        break;
      case "all":
        baseList = appointments;
        break;
      case "upcoming":
      default:
        baseList = upcoming;
        break;
    }

    // 2. Filter by mode
    if (urlMode !== "all") {
      baseList = baseList.filter((a) => a.service_mode?.service_method === urlMode);
    }

    // 3. Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      baseList = baseList.filter((a) => {
        const serviceName = a.service?.service_name?.toLowerCase() || "";
        const practitionerName = `${a.practitioner?.first_name || ""} ${a.practitioner?.last_name || ""}`.toLowerCase();
        const mode = a.service_mode?.service_method?.toLowerCase() || "";
        const date = a.appointment_date.toLowerCase();

        return (
          serviceName.includes(q) ||
          practitionerName.includes(q) ||
          mode.includes(q) ||
          date.includes(q)
        );
      });
    }

    return baseList;
  }, [urlStatus, urlMode, searchQuery, upcoming, completed, cancelled, appointments]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() || urlStatus !== "upcoming" || urlMode !== "all",
  );

  const handleResetFilters = () => {
    setSearchQuery("");
    updateUrl({ search: null, status: null, mode: null });
  };

  return (
    <div className="space-y-6">
      {/* Filter and Search Bar (matching Notification Center UI) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search appointments by service or practitioner..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-8 text-xs h-9"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                updateUrl({ search: null });
              }}
              className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {/* Segmented Controls for Attendance Mode */}
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-muted p-1 text-xs">
            <button
              type="button"
              onClick={() => updateUrl({ mode: "all" })}
              className={cn(
                "rounded-md px-3 py-1 font-medium transition-colors",
                urlMode === "all"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              All Modes ({appointments.length})
            </button>
            <button
              type="button"
              onClick={() => updateUrl({ mode: "PHYSICAL" })}
              className={cn(
                "rounded-md px-3 py-1 font-medium transition-colors",
                urlMode === "PHYSICAL"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Physical ({physicalCount})
            </button>
            <button
              type="button"
              onClick={() => updateUrl({ mode: "ONLINE" })}
              className={cn(
                "rounded-md px-3 py-1 font-medium transition-colors",
                urlMode === "ONLINE"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Online ({onlineCount})
            </button>
          </div>
        </div>
      </div>

      {/* Appointment Status Filters (Pills with Filter icon) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <Filter className="size-3.5 text-muted-foreground mr-1 shrink-0" />
        {statusTabs.map((tab) => {
          const isActive = urlStatus === tab.key;

          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => updateUrl({ status: tab.key })}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors shrink-0 flex items-center gap-1.5",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80",
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.2 text-[10px] font-bold leading-tight",
                  isActive
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-muted-foreground/20 text-muted-foreground",
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Appointment Grid or Empty State */}
      {displayedAppointments.length === 0 ? (
        <EmptyAppointmentState
          title={
            hasActiveFilters
              ? "No matching appointments"
              : urlStatus === "upcoming"
                ? "No upcoming appointments"
                : urlStatus === "completed"
                  ? "No completed consultations yet"
                  : urlStatus === "cancelled"
                    ? "No cancelled appointments"
                    : "No appointments on record"
          }
          description={
            hasActiveFilters
              ? "Try adjusting your search query, status tab, or attendance mode to view other appointments."
              : urlStatus === "upcoming"
                ? "You do not have any upcoming therapy consultations scheduled. Click below to book a new appointment."
                : urlStatus === "completed"
                  ? "Completed sessions will appear here along with options to leave session feedback."
                  : urlStatus === "cancelled"
                    ? "No appointments have been cancelled."
                    : "Browse services to book your first clinical consultation."
          }
          showAction={urlStatus === "upcoming" || urlStatus === "all"}
          onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
          {displayedAppointments.map((appointment) => (
            <AppointmentCard
              key={appointment.id}
              appointment={appointment}
              autoOpenFeedback={feedbackAppointmentId === appointment.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
