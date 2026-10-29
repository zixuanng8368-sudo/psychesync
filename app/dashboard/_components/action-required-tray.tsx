"use client";

import { useState } from "react";
import Link from "next/link";
import {
  PractitionerPendingNoteItem,
  PractitionerUnbilledSessionItem,
  PractitionerUnreviewedAssessmentItem,
} from "@/type/dashboard";
import { formatDate, formatTime, formatPrice } from "@/util/formatter";
import { Button } from "@/components/ui/button";
import {
  FileText,
  ClipboardList,
  Receipt,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Clock,
} from "lucide-react";

interface ActionRequiredTrayProps {
  unlockedNotes: PractitionerPendingNoteItem[];
  unreviewedAssessments: PractitionerUnreviewedAssessmentItem[];
  unbilledSessions: PractitionerUnbilledSessionItem[];
}

export function ActionRequiredTray({
  unlockedNotes,
  unreviewedAssessments,
  unbilledSessions,
}: ActionRequiredTrayProps) {
  const [activeTab, setActiveTab] = useState<"notes" | "assessments" | "billing">(
    unlockedNotes.length > 0
      ? "notes"
      : unreviewedAssessments.length > 0
      ? "assessments"
      : "billing"
  );

  const totalActions =
    unlockedNotes.length + unreviewedAssessments.length + unbilledSessions.length;

  return (
    <div id="action-tray" className="rounded-xl border bg-card p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight">Action Required</h2>
            {totalActions > 0 ? (
              <span className="inline-flex items-center rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400 border border-amber-500/20">
                {totalActions} Pending
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                All Cleared
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Clinical items requiring your signature, review, or billing action (14-day lookback).
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1.5 p-1 bg-muted/60 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTab === "notes"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>SOAP Notes</span>
            {unlockedNotes.length > 0 && (
              <span className="ml-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 px-1.5 py-0.2 text-[10px] font-bold">
                {unlockedNotes.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("assessments")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTab === "assessments"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Psychometrics</span>
            {unreviewedAssessments.length > 0 && (
              <span className="ml-0.5 rounded-full bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.2 text-[10px] font-bold">
                {unreviewedAssessments.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("billing")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              activeTab === "billing"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Unbilled</span>
            {unbilledSessions.length > 0 && (
              <span className="ml-0.5 rounded-full bg-teal-500/20 text-teal-700 dark:text-teal-300 px-1.5 py-0.2 text-[10px] font-bold">
                {unbilledSessions.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="mt-4">
        {/* TAB 1: PENDING SOAP NOTES */}
        {activeTab === "notes" && (
          <div>
            {unlockedNotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
                <p className="text-sm font-medium">All clinical notes are signed and up-to-date</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  No unlocked or missing SOAP notes from sessions in the past 14 days.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {unlockedNotes.map((note) => (
                  <div
                    key={note.appointmentId}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{note.clientName}</span>
                        {note.hasDraftNote ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded border border-amber-500/20">
                            Draft In Progress
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-rose-500/10 text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded border border-rose-500/20">
                            Missing Note
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{formatDate(note.appointmentDate)}</span>
                        <span>•</span>
                        <span>{formatTime(note.startTime)}</span>
                        <span>•</span>
                        <span>{note.serviceName}</span>
                      </div>
                    </div>

                    <Button asChild size="sm" variant="outline" className="self-end sm:self-auto shrink-0">
                      <Link href={`/dashboard/appointment/${note.appointmentId}`}>
                        <Lock className="h-3 w-3 mr-1 text-muted-foreground" />
                        <span>Sign & Lock Note</span>
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: UNREVIEWED PSYCHOMETRICS */}
        {activeTab === "assessments" && (
          <div>
            {unreviewedAssessments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
                <p className="text-sm font-medium">No pending psychometric assessments</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  All completed client questionnaires have been reviewed.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {unreviewedAssessments.map((item) => (
                  <div
                    key={item.assignmentId}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{item.templateTitle}</span>
                        <span className="text-xs text-muted-foreground">({item.clientName})</span>
                        {item.hasCriticalFlag && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-destructive/15 text-destructive px-2 py-0.5 rounded border border-destructive/20 animate-pulse">
                            <AlertTriangle className="h-3 w-3" />
                            Critical Flag
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Category: {item.category}</span>
                        {item.totalScore !== null && (
                          <>
                            <span>•</span>
                            <span className="font-medium text-foreground">Score: {item.totalScore}</span>
                          </>
                        )}
                        {item.severityLevel && (
                          <>
                            <span>•</span>
                            <span className="capitalize">{item.severityLevel.toLowerCase()}</span>
                          </>
                        )}
                        {item.submittedAt && (
                          <>
                            <span>•</span>
                            <span>{formatDate(item.submittedAt)}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <Button asChild size="sm" variant="outline" className="self-end sm:self-auto shrink-0">
                      <Link href="/dashboard/client">
                        <span>Review Trajectory</span>
                        <ArrowRight className="h-3 w-3 ml-1" />
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: UNBILLED SESSIONS */}
        {activeTab === "billing" && (
          <div>
            {unbilledSessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
                <p className="text-sm font-medium">All completed consultations are billed</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  No unbilled completed sessions requiring invoice creation.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {unbilledSessions.map((session) => (
                  <div
                    key={session.appointmentId}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{session.clientName}</span>
                        <span className="text-xs font-semibold text-primary">
                          {formatPrice(session.price)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{formatDate(session.appointmentDate)}</span>
                        <span>•</span>
                        <span>{formatTime(session.startTime)}</span>
                        <span>•</span>
                        <span>{session.serviceName}</span>
                      </div>
                    </div>

                    <Button asChild size="sm" variant="outline" className="self-end sm:self-auto shrink-0">
                      <Link href="/dashboard/invoices">
                        <Receipt className="h-3 w-3 mr-1" />
                        <span>Create Invoice</span>
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
