"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  Video,
  MapPin,
  User,
  Plus,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClientDossierAppointment, ClientDossierCase } from "@/type/clients";
import { formatDate } from "@/util/formatter";
import CreateClientAppointmentDialog from "./create-client-appointment-dialog";

interface AppointmentsTabProps {
  clientId: string;
  clientName?: string;
  cases?: ClientDossierCase[];
  appointments: ClientDossierAppointment[];
}

export default function AppointmentsTab({
  clientId,
  clientName = "Client",
  cases = [],
  appointments,
}: Readonly<AppointmentsTabProps>) {
  const [filter, setFilter] = useState<
    "ALL" | "UPCOMING" | "COMPLETED" | "CANCEL" | "NO_SHOW"
  >("ALL");

  const today = new Date().toISOString().split("T")[0];

  const filteredAppointments = appointments.filter((a) => {
    if (filter === "UPCOMING") {
      return a.appointment_date >= today && a.appointment_status !== "CANCEL";
    }
    if (filter === "COMPLETED") {
      return a.appointment_status === "COMPLETED";
    }
    if (filter === "CANCEL") {
      return a.appointment_status === "CANCEL";
    }
    if (filter === "NO_SHOW") {
      return a.appointment_status === "NO_SHOW";
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5 bg-muted/50 p-1 rounded-lg border border-border/50 text-xs">
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className={`px-3 py-1 rounded-md font-medium transition-colors ${
              filter === "ALL"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All ({appointments.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("UPCOMING")}
            className={`px-3 py-1 rounded-md font-medium transition-colors ${
              filter === "UPCOMING"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Upcoming
          </button>
          <button
            type="button"
            onClick={() => setFilter("COMPLETED")}
            className={`px-3 py-1 rounded-md font-medium transition-colors ${
              filter === "COMPLETED"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Completed
          </button>
          <button
            type="button"
            onClick={() => setFilter("CANCEL")}
            className={`px-3 py-1 rounded-md font-medium transition-colors ${
              filter === "CANCEL"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Cancelled
          </button>
          <button
            type="button"
            onClick={() => setFilter("NO_SHOW")}
            className={`px-3 py-1 rounded-md font-medium transition-colors ${
              filter === "NO_SHOW"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            No Show
          </button>
        </div>

        <CreateClientAppointmentDialog
          clientId={clientId}
          clientName={clientName}
          cases={cases}
        />
      </div>

      {/* Appointments List */}
      {filteredAppointments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-3">
          <Calendar className="h-8 w-8 text-muted-foreground mx-auto" />
          <p className="text-sm font-semibold text-foreground">
            No appointments match this filter
          </p>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            View all appointments or schedule a new consultation session for this client.
          </p>
          <CreateClientAppointmentDialog
            clientId={clientId}
            clientName={clientName}
            cases={cases}
            trigger={
              <Button size="sm" className="gap-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                <span>Create Appointment</span>
              </Button>
            }
          />
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10px] font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Session Date</th>
                  <th className="px-5 py-3.5">Service & Mode</th>
                  <th className="px-5 py-3.5">Practitioner</th>
                  <th className="px-5 py-3.5">Attendance</th>
                  <th className="px-5 py-3.5">Billing</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredAppointments.map((appt) => {
                  const isOnline =
                    appt.service_mode?.service_method?.toUpperCase() === "ONLINE";
                  const practitionerName = appt.practitioner
                    ? `${appt.practitioner.first_name} ${appt.practitioner.last_name}`
                    : "Clinical Staff";

                  return (
                    <tr
                      key={appt.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      {/* Date & Time */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="font-semibold text-foreground">
                          {formatDate(appt.appointment_date)}
                        </div>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" />
                          {appt.start_time.slice(0, 5)} - {appt.end_time.slice(0, 5)}
                        </div>
                      </td>

                      {/* Service & Mode */}
                      <td className="px-5 py-4">
                        <div className="font-medium text-foreground">
                          {appt.service?.service_name ?? "Clinical Consultation"}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5">
                          {isOnline ? (
                            <Video className="h-3 w-3 text-sky-500" />
                          ) : (
                            <MapPin className="h-3 w-3 text-amber-500" />
                          )}
                          <span>{appt.service_mode?.service_method || "In-Clinic"}</span>
                          {appt.service?.duration && (
                            <span>• {appt.service.duration} mins</span>
                          )}
                        </div>
                      </td>

                      {/* Practitioner */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-foreground">
                          <User className="h-3 w-3 text-muted-foreground" />
                          <span>{practitionerName}</span>
                        </div>
                      </td>

                      {/* Attendance Status */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-semibold border ${
                            appt.appointment_status === "COMPLETED"
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                              : appt.appointment_status === "CONFIRMED"
                              ? "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20"
                              : appt.appointment_status === "CANCEL"
                              ? "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20"
                              : "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20"
                          }`}
                        >
                          ● {appt.appointment_status}
                        </span>
                      </td>

                      {/* Billing Status */}
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[10px] font-semibold border ${
                            appt.billing_status === "BILLED"
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                              : appt.billing_status === "INVOICED"
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                              : "bg-muted text-muted-foreground border-border"
                          }`}
                        >
                          {appt.billing_status === "BILLED"
                            ? "Billed"
                            : appt.billing_status === "INVOICED"
                            ? "Invoiced"
                            : "Unbilled"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {isOnline && appt.appointment_status !== "CANCEL" && appt.appointment_status !== "COMPLETED" && (
                            <Button
                              size="sm"
                              asChild
                              className="h-7 px-2.5 text-xs gap-1.5 bg-sky-600 hover:bg-sky-700 text-white font-medium shadow-xs"
                            >
                              <Link href={`/dashboard/appointment/${appt.id}/call`}>
                                <Video className="h-3 w-3" />
                                <span>Join Telehealth</span>
                              </Link>
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            asChild
                            className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                          >
                            <Link href={`/dashboard/appointment/${appt.id}`}>
                              <span>View</span>
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
