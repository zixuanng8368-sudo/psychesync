"use client";

import { useState, useMemo } from "react";
import { AppointmentCard } from "./appointment-card";
import { EmptyAppointmentState } from "./empty-appointment-state";
import { AppointmentItem } from "@/type/appointment";
import { CheckCircle2, Clock, XCircle, ListFilter } from "lucide-react";

type TabKey = "upcoming" | "completed" | "cancelled" | "all";

interface AppointmentListProps {
  appointments: AppointmentItem[];
}

export function AppointmentList({
  appointments,
}: Readonly<AppointmentListProps>) {
  const [activeTab, setActiveTab] = useState<TabKey>("upcoming");

  // Categorize appointments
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

  const displayedAppointments = useMemo(() => {
    switch (activeTab) {
      case "upcoming":
        return upcoming;
      case "completed":
        return completed;
      case "cancelled":
        return cancelled;
      case "all":
      default:
        return appointments;
    }
  }, [activeTab, upcoming, completed, cancelled, appointments]);

  const tabs: {
    key: TabKey;
    label: string;
    icon: React.ElementType;
    count: number;
  }[] = [
    {
      key: "upcoming",
      label: "Upcoming",
      icon: Clock,
      count: upcoming.length,
    },
    {
      key: "completed",
      label: "Completed & Past",
      icon: CheckCircle2,
      count: completed.length,
    },
    {
      key: "cancelled",
      label: "Cancelled",
      icon: XCircle,
      count: cancelled.length,
    },
    {
      key: "all",
      label: "All History",
      icon: ListFilter,
      count: appointments.length,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border pb-1 scrollbar-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;

          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                  isActive
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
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
            activeTab === "upcoming"
              ? "No upcoming appointments"
              : activeTab === "completed"
                ? "No completed consultations yet"
                : activeTab === "cancelled"
                  ? "No cancelled appointments"
                  : "No appointments on record"
          }
          description={
            activeTab === "upcoming"
              ? "You do not have any upcoming therapy consultations scheduled. Click below to book a new appointment."
              : activeTab === "completed"
                ? "Completed sessions will appear here along with options to leave session feedback."
                : activeTab === "cancelled"
                  ? "No appointments have been cancelled."
                  : "Browse services to book your first clinical consultation."
          }
          showAction={activeTab === "upcoming" || activeTab === "all"}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
          {displayedAppointments.map((appointment) => (
            <AppointmentCard key={appointment.id} appointment={appointment} />
          ))}
        </div>
      )}
    </div>
  );
}
