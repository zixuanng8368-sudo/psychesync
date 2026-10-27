"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  Folder,
  FolderPlus,
  ArrowRight,
  ShieldAlert,
  ShieldCheck,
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
import EditClientProfileDialog from "./edit-client-profile-dialog";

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

  const hasEmergency =
    Boolean(profile?.emergency_contact_name?.trim()) &&
    Boolean(profile?.emergency_contact_phone?.trim());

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
              <Button asChild size="sm" className="gap-1.5 text-xs">
                <Link href="/dashboard/appointment">
                  <Plus className="h-3.5 w-3.5" />
                  <span>Book Appointment</span>
                </Link>
              </Button>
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
                            <Video className="h-3 w-3" />
                            <span>Join Call</span>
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
      </div>

      {/* Right 1 Col: Active Case, Emergency, Billing Snapshot */}
      <div className="space-y-6">
        {/* 1. Active Case Card */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Folder className="h-4 w-4 text-primary" />
              <span>Active Case</span>
            </h3>

            {activeCase ? (
              <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                OPEN
              </span>
            ) : null}
          </div>

          {activeCase ? (
            <div className="space-y-3">
              <div>
                <h4 className="font-semibold text-sm text-foreground">
                  {activeCase.case_title}
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Opened on {formatDate(activeCase.opened_date)}
                </p>
              </div>

              {activeCase.diagnosis && (
                <div className="rounded-md bg-muted/40 p-2.5 border border-border/50 text-xs space-y-1">
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground">
                    Clinical Diagnosis
                  </span>
                  <p className="text-foreground line-clamp-2">
                    {activeCase.diagnosis}
                  </p>
                </div>
              )}

              {activeCase.case_description && (
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {activeCase.case_description}
                </p>
              )}

              <Button asChild size="sm" className="w-full gap-1.5 text-xs">
                <Link href={`/dashboard/client/${clientId}/case/${activeCase.id}`}>
                  <span>Open Case Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          ) : (
            <div className="py-4 text-center space-y-3">
              <p className="text-xs text-muted-foreground">
                No active case for this client.
              </p>
              <NewCaseDialog
                clientId={clientId}
                clientName={clientName}
                trigger={
                  <Button size="sm" variant="outline" className="w-full gap-1.5 text-xs">
                    <FolderPlus className="h-3.5 w-3.5" />
                    <span>Create New Case</span>
                  </Button>
                }
              />
            </div>
          )}
        </div>

        {/* 2. Emergency Safety Status Card */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              {hasEmergency ? (
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              )}
              <span>Emergency Contact</span>
            </h3>

            <span
              className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[10px] font-semibold border ${
                hasEmergency
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
              }`}
            >
              {hasEmergency ? "Verified" : "Missing"}
            </span>
          </div>

          {hasEmergency ? (
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-medium">
                  Next-of-Kin
                </span>
                <p className="font-semibold text-foreground">
                  {profile?.emergency_contact_name}
                  {profile?.emergency_contact_relationship && (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      ({profile.emergency_contact_relationship})
                    </span>
                  )}
                </p>
              </div>

              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-medium">
                  Contact Number
                </span>
                <p className="font-mono text-foreground">
                  {profile?.emergency_contact_phone}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-md p-2.5 leading-relaxed">
                No emergency next-of-kin registered. Clinical crisis protocols require an emergency contact.
              </p>
              <EditClientProfileDialog
                clientId={clientId}
                profile={profile}
                trigger={
                  <Button size="sm" variant="outline" className="w-full text-xs">
                    Add Emergency Contact
                  </Button>
                }
              />
            </div>
          )}
        </div>

        {/* 3. Carepatron-Style Billing Snapshot */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-primary" />
              <span>Billing Balance</span>
            </h3>
          </div>

          <div className="space-y-3">
            <div className="bg-primary/5 rounded-lg border border-primary/10 p-4 text-center">
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                Outstanding Balance
              </span>
              <div className="text-2xl font-bold text-foreground mt-1 tracking-tight">
                MYR {financialSummary.totalPending.toFixed(2)}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-md bg-muted/40 p-2 border border-border/40">
                <span className="text-[10px] text-muted-foreground block">Billed</span>
                <span className="font-semibold text-foreground">
                  MYR {financialSummary.totalBilled.toFixed(2)}
                </span>
              </div>
              <div className="rounded-md bg-muted/40 p-2 border border-border/40">
                <span className="text-[10px] text-muted-foreground block">Paid</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  MYR {financialSummary.totalPaid.toFixed(2)}
                </span>
              </div>
              <div className="rounded-md bg-muted/40 p-2 border border-border/40">
                <span className="text-[10px] text-muted-foreground block">Unbilled</span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  {financialSummary.uninvoicedCount}
                </span>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigateTab("billing")}
              className="w-full gap-1.5 text-xs"
            >
              <span>View Full Ledger</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
