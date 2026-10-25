"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  Calendar,
  ExternalLink,
  ShieldCheck,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CaseAppointmentSummary, CaseProgressStats } from "@/type/case";
import { formatDate, formatTime } from "@/util/formatter";
import { CaseScheduleDialog } from "./case-schedule-dialog";

interface CaseProgressHubProps {
  stats: CaseProgressStats;
  appointments: CaseAppointmentSummary[];
  caseId?: string;
  clientId?: string;
  clientName?: string;
  isClosed?: boolean;
}

const MILESTONE_STAGES = [
  { key: "INTAKE", label: "Intake & Assessment", desc: "Diagnostic formulation & baseline" },
  { key: "ACTIVE_INTERVENTION", label: "Active Intervention", desc: "Targeting symptom relief & coping" },
  { key: "MAINTENANCE", label: "Maintenance & Review", desc: "Consolidating gains & relapse prevention" },
  { key: "DISCHARGE", label: "Discharge & Completion", desc: "Therapeutic goals achieved / closed" },
];

export function CaseProgressHub({
  stats,
  appointments,
  caseId,
  clientId,
  clientName = "Client",
  isClosed = false,
}: Readonly<CaseProgressHubProps>) {
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const currentStageIndex = MILESTONE_STAGES.findIndex(
    (s) => s.key === stats.milestoneStage,
  );

  return (
    <div className="space-y-6">
      {/* 1. Milestone Progression Flow */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold">Care Trajectory & Milestones</h2>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {stats.weeksActive} {stats.weeksActive === 1 ? "week" : "weeks"} in care
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {MILESTONE_STAGES.map((stage, idx) => {
            const isCompleted = idx < currentStageIndex;
            const isCurrent = idx === currentStageIndex;

            return (
              <div
                key={stage.key}
                className={`relative rounded-xl border p-3.5 transition-all ${
                  isCurrent
                    ? "border-primary bg-primary/5 shadow-sm"
                    : isCompleted
                      ? "border-emerald-500/30 bg-emerald-500/5 text-muted-foreground"
                      : "border-border/60 bg-muted/20 opacity-60"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Stage {idx + 1}
                  </span>
                  {isCompleted && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {isCurrent && (
                    <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse" />
                  )}
                </div>
                <h3 className="text-xs font-semibold text-foreground">
                  {stage.label}
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                  {stage.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Quantitative Attendance Analytics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Total Sessions</span>
          <p className="text-2xl font-bold text-foreground">
            {stats.totalSessions}
          </p>
          <span className="text-[11px] text-muted-foreground">
            {stats.completedSessions} completed
          </span>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Attendance Rate</span>
          <p className="text-2xl font-bold text-foreground">
            {stats.attendanceRate}%
          </p>
          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden mt-1">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${stats.attendanceRate}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">No-Shows / Cancelled</span>
          <p className="text-2xl font-bold text-foreground">
            {stats.noShowSessions + stats.cancelledSessions}
          </p>
          <span className="text-[11px] text-muted-foreground">
            {stats.noShowSessions} no-shows, {stats.cancelledSessions} cancelled
          </span>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Upcoming Sessions</span>
          <p className="text-2xl font-bold text-primary">
            {stats.upcomingSessions}
          </p>
          <span className="text-[11px] text-muted-foreground">
            Scheduled on calendar
          </span>
        </div>
      </div>

      {/* 3. Session Timeline */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">
              Case Appointments & Session Flow
            </h2>
            <span className="text-xs text-muted-foreground ml-1">
              ({appointments.length} recorded {appointments.length === 1 ? "session" : "sessions"})
            </span>
          </div>

          {caseId && clientId && !isClosed && (
            <Button
              type="button"
              size="sm"
              onClick={() => setIsScheduleOpen(true)}
              className="gap-1.5 text-xs font-semibold h-8 w-fit"
            >
              <Plus className="h-3.5 w-3.5" />
              Schedule Session
            </Button>
          )}
        </div>

        {appointments.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">
            No appointments have been linked to this case yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {appointments.map((appt) => {
              const note = appt.clinical_note;

              return (
                <div
                  key={appt.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-border/80 bg-background/50 p-3 hover:bg-muted/40 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-xs text-foreground">
                        {formatDate(appt.appointment_date)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        at {formatTime(appt.start_time)}
                      </span>

                      <span
                        className={`inline-flex items-center rounded-sm px-1.5 py-0.2 text-[10px] font-semibold ${
                          appt.appointment_status === "COMPLETED"
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : appt.appointment_status === "CONFIRMED"
                              ? "bg-blue-500/10 text-blue-700 dark:text-blue-400"
                              : "bg-destructive/10 text-destructive"
                        }`}
                      >
                        {appt.appointment_status}
                      </span>

                      {appt.service_method && (
                        <span className="text-[10px] font-medium bg-muted px-1.5 py-0.2 rounded text-muted-foreground">
                          {appt.service_method}
                        </span>
                      )}
                    </div>
                    {appt.service_name && (
                      <p className="text-[11px] text-muted-foreground">
                        {appt.service_name}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {/* Note Status Badge */}
                    {note ? (
                      note.is_locked ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
                          <ShieldCheck className="h-3 w-3" />
                          <span>Note Locked</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-1 rounded">
                          <span>Draft Note</span>
                        </span>
                      )
                    ) : (
                      <span className="text-[11px] text-muted-foreground bg-muted/60 px-2 py-1 rounded">
                        No Note Recorded
                      </span>
                    )}

                    <Button variant="ghost" size="sm" asChild className="h-7 text-xs gap-1">
                      <Link href={`/dashboard/appointment/${appt.id}`}>
                        <span>View</span>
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
      {/* Case Schedule Dialog */}
      {caseId && clientId && isScheduleOpen && (
        <CaseScheduleDialog
          open={isScheduleOpen}
          onOpenChange={setIsScheduleOpen}
          caseId={caseId}
          clientId={clientId}
          clientName={clientName}
        />
      )}
    </div>
  );
}
