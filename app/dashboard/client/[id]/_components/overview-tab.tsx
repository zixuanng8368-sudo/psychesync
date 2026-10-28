"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Star,
  Calendar,
  Clock,
  Folder,
  FolderPlus,
  ArrowRight,
  CreditCard,
  User,
  Plus,
  Video,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ClientDossierAppointment,
  ClientDossierCase,
  ClientFinancialSummary,
  ClientProfileRecord,
} from "@/type/clients";
import { formatDate } from "@/util/formatter";
import { NewCaseDialog } from "@/components/cases/new-case-dialog";
import CreateClientAppointmentDialog from "./create-client-appointment-dialog";

interface OverviewTabProps {
  clientId: string;
  clientName: string;
  cases: ClientDossierCase[];
  appointments: ClientDossierAppointment[];
  profile?: ClientProfileRecord | null;
  financialSummary: ClientFinancialSummary;
  onNavigateTab: (tab: string) => void;
}

export default function OverviewTab({
  clientId,
  clientName,
  cases,
  appointments,
  profile,
  financialSummary,
  onNavigateTab,
}: Readonly<OverviewTabProps>) {
  const [appointmentFilter, setAppointmentFilter] = useState<
    "UPCOMING" | "PAST" | "ALL"
  >("UPCOMING");

  const now = new Date().toISOString();
  const activeCase = cases.find((c) => c.case_status === "OPEN");

  const upcomingAppointments = appointments.filter(
    (a) =>
      a.appointment_date >= now.split("T")[0] &&
      a.appointment_status !== "CANCEL",
  );

  const pastAppointments = appointments.filter(
    (a) =>
      a.appointment_date < now.split("T")[0] ||
      a.appointment_status === "COMPLETED",
  );

  const displayedAppointments =
    appointmentFilter === "UPCOMING"
      ? upcomingAppointments
      : appointmentFilter === "PAST"
      ? pastAppointments
      : appointments;

  const feedbacks = appointments
    .filter((a) => a.feedback)
    .map((a) => ({
      ...a.feedback!,
      appointmentDate: a.appointment_date,
      serviceName: a.service?.service_name ?? "Clinical Consultation",
    }));

  const averageRating =
    feedbacks.length > 0
      ? (feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length).toFixed(1)
      : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left 2 Cols: Appointment History Widget */}
      <div className="lg:col-span-2 space-y-6">
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                <Calendar className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  Appointment History
                </h3>
                <p className="text-xs text-muted-foreground">
                  Total appointments ({appointments.length})
                </p>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 bg-muted/50 p-1 rounded-lg border border-border/50 text-xs">
              <button
                type="button"
                onClick={() => setAppointmentFilter("UPCOMING")}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  appointmentFilter === "UPCOMING"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Upcoming ({upcomingAppointments.length})
              </button>
              <button
                type="button"
                onClick={() => setAppointmentFilter("PAST")}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  appointmentFilter === "PAST"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Past ({pastAppointments.length})
              </button>
              <button
                type="button"
                onClick={() => setAppointmentFilter("ALL")}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  appointmentFilter === "ALL"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All ({appointments.length})
              </button>
            </div>
          </div>

          {/* Appointments Feed */}
          {displayedAppointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                <Calendar className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  No {appointmentFilter.toLowerCase()} appointments
                </p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Schedule consultations to track session continuity and clinical progress.
                </p>
              </div>
              <CreateClientAppointmentDialog
                clientId={clientId}
                clientName={clientName}
                cases={cases}
                trigger={
                  <Button size="sm" className="gap-1.5 text-xs">
                    <Plus className="h-3.5 w-3.5" />
                    <span>Book Appointment</span>
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="space-y-3">
              {displayedAppointments.map((appt) => {
                const isOnline =
                  appt.service_mode?.service_method?.toUpperCase() === "ONLINE";
                const practitionerName = appt.practitioner
                  ? `${appt.practitioner.first_name} ${appt.practitioner.last_name}`
                  : "Clinical Staff";

                return (
                  <div
                    key={appt.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border bg-background p-4 transition-colors hover:border-primary/40"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex flex-col items-center justify-center text-primary shrink-0">
                        <span className="text-[10px] font-semibold uppercase leading-none">
                          {new Date(appt.appointment_date).toLocaleString("en-US", {
                            month: "short",
                          })}
                        </span>
                        <span className="text-sm font-bold leading-none mt-0.5">
                          {new Date(appt.appointment_date).getDate()}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-foreground">
                            {appt.service?.service_name ?? "Clinical Consultation"}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[10px] font-medium border ${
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
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {appt.start_time.slice(0, 5)} - {appt.end_time.slice(0, 5)}
                          </span>
                          <span className="flex items-center gap-1">
                            {isOnline ? (
                              <Video className="h-3 w-3 text-sky-500" />
                            ) : (
                              <MapPin className="h-3 w-3 text-amber-500" />
                            )}
                            {appt.service_mode?.service_method || "Clinic"}
                          </span>
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {practitionerName}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {isOnline && appt.appointment_status !== "CANCEL" && appt.appointment_status !== "COMPLETED" && (
                        <Button
                          size="sm"
                          asChild
                          className="bg-sky-600 hover:bg-sky-700 text-white text-xs gap-1.5 h-7 px-2.5 font-medium shadow-xs"
                        >
                          <Link href={`/dashboard/appointment/${appt.id}/call`}>
                            <Video className="h-3.5 w-3.5" />
                            <span>Join Telehealth</span>
                          </Link>
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="gap-1 text-xs h-7 px-2.5"
                      >
                        <Link href={`/dashboard/appointment/${appt.id}`}>
                          <span>Details</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Clinical Case Context Card */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Folder className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h4 className="text-sm font-semibold text-foreground">
                Active Clinical Case
              </h4>
            </div>

            {activeCase ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onNavigateTab("cases")}
                className="text-xs h-7 gap-1 text-primary hover:text-primary"
              >
                <span>View Full Case</span>
                <ArrowRight className="h-3 w-3" />
              </Button>
            ) : (
              <NewCaseDialog clientId={clientId} clientName={clientName} />
            )}
          </div>

          {activeCase ? (
            <div className="space-y-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-foreground">
                    {activeCase.case_title}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 px-1.5 py-0.2 text-[10px] font-medium">
                    ● ACTIVE
                  </span>
                </div>
                {activeCase.case_description && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                    {activeCase.case_description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                <div className="rounded-md bg-muted/40 p-2.5">
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                    Working Diagnosis
                  </span>
                  <p className="text-foreground font-medium mt-0.5">
                    {activeCase.diagnosis || "Pending diagnostic assessment"}
                  </p>
                </div>
                <div className="rounded-md bg-muted/40 p-2.5">
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                    Treatment Approach
                  </span>
                  <p className="text-foreground font-medium mt-0.5">
                    {activeCase.treatment_plan || "Plan formulation in progress"}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border p-6 text-center space-y-2">
              <FolderPlus className="h-6 w-6 text-muted-foreground mx-auto" />
              <p className="text-xs font-semibold text-foreground">
                No active case open
              </p>
              <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                Opening an active case establishes structured episode continuity and treatment tracking.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Financial Summary & Session Feedback */}
      <div className="space-y-6">
        {/* 1. Client Session Feedback Card */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <h4 className="text-sm font-semibold text-foreground">
                Client Session Feedback
              </h4>
            </div>
            {averageRating && (
              <span className="inline-flex items-center gap-1 rounded-sm bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 px-2 py-0.5 text-xs font-bold">
                ★ {averageRating} / 5.0
              </span>
            )}
          </div>

          {feedbacks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-muted/20 p-6 text-center space-y-2">
              <div className="mx-auto h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                <Star className="h-4 w-4" />
              </div>
              <p className="text-xs font-semibold text-foreground">
                No session feedback submitted
              </p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Clients can rate and review clinical consultations upon completion from their portal.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {feedbacks.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-border/80 bg-muted/20 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-3.5 w-3.5 ${
                            star <= item.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-muted-foreground/30"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {formatDate(item.appointmentDate)}
                    </span>
                  </div>

                  <p className="text-xs text-foreground/90 italic leading-relaxed">
                    &ldquo;{item.feedback_text || "No written review provided."}&rdquo;
                  </p>

                  <div className="text-[10px] text-muted-foreground font-medium pt-1 border-t border-border/40 flex items-center justify-between">
                    <span>{item.serviceName}</span>
                    <span>{formatDate(item.created_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 2. Financial Overview */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h4 className="text-sm font-semibold text-foreground">
                Financial Snapshot
              </h4>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigateTab("billing")}
              className="text-xs h-7 gap-1 text-primary hover:text-primary"
            >
              <span>Ledger</span>
              <ArrowRight className="h-3 w-3" />
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-border bg-background p-3">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                Total Billed
              </span>
              <span className="text-lg font-bold text-foreground">
                RM {financialSummary.totalBilled.toFixed(2)}
              </span>
            </div>

            <div className="rounded-lg border border-border bg-background p-3">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                Total Collected
              </span>
              <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                RM {financialSummary.totalPaid.toFixed(2)}
              </span>
            </div>

            <div className="rounded-lg border border-border bg-background p-3">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                Pending Balance
              </span>
              <span className="text-lg font-bold text-amber-600 dark:text-amber-400">
                RM {financialSummary.totalPending.toFixed(2)}
              </span>
            </div>

            <div className="rounded-lg border border-border bg-background p-3">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                Unbilled Sessions
              </span>
              <span className="text-lg font-bold text-foreground">
                {financialSummary.uninvoicedCount}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
