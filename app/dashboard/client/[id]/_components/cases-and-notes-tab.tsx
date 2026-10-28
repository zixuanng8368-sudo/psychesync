"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Folder,
  FolderPlus,
  FileText,
  Lock,
  Unlock,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Calendar,
  Clock,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClientDossierCase } from "@/type/clients";
import { ClinicalNoteItem } from "@/type/clinical-notes";
import { formatDate } from "@/util/formatter";
import { NewCaseDialog } from "@/components/cases/new-case-dialog";
import { EditCaseDetailsDialog } from "@/components/cases/edit-case-details-dialog";

interface CasesAndNotesTabProps {
  clientId: string;
  clientName: string;
  cases: ClientDossierCase[];
  notesByCaseId: Record<string, ClinicalNoteItem[]>;
}

export default function CasesAndNotesTab({
  clientId,
  clientName,
  cases,
  notesByCaseId,
}: Readonly<CasesAndNotesTabProps>) {
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    cases[0]?.id ?? "",
  );
  const [expandedNoteIds, setExpandedNoteIds] = useState<Set<string>>(
    new Set(),
  );

  const selectedCase =
    cases.find((c) => c.id === selectedCaseId) || cases[0];
  const caseNotes = selectedCase ? notesByCaseId[selectedCase.id] || [] : [];

  const toggleNote = (id: string) => {
    setExpandedNoteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  if (cases.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-4">
        <div className="mx-auto h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          <FileText className="h-8 w-8" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-foreground">
            No Clinical Cases Recorded
          </h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Clinical cases organize episodes of care, ICD-10/DSM-5 diagnoses, treatment plans, and session SOAP notes for this client.
          </p>
        </div>
        <NewCaseDialog
          clientId={clientId}
          clientName={clientName}
          trigger={
            <Button size="sm" className="gap-1.5 text-xs">
              <FolderPlus className="h-4 w-4" />
              <span>Create First Case</span>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Case Switcher & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mr-1 flex items-center gap-1.5">
            <Folder className="h-3.5 w-3.5" />
            <span>Cases ({cases.length}):</span>
          </span>

          {cases.map((c) => {
            const isSelected = c.id === selectedCase?.id;
            const isOpen = c.case_status === "OPEN";

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCaseId(c.id)}
                className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-muted/40 text-foreground border-border hover:bg-muted"
                }`}
              >
                <span>{c.case_title}</span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    isOpen ? "bg-emerald-400" : "bg-zinc-400"
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <NewCaseDialog
            clientId={clientId}
            clientName={clientName}
            trigger={
              <Button size="sm" variant="outline" className="gap-1.5 text-xs">
                <FolderPlus className="h-3.5 w-3.5" />
                <span>New Case</span>
              </Button>
            }
          />
        </div>
      </div>

      {/* Selected Case Detail Card */}
      {selectedCase && (
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-foreground">
                  {selectedCase.case_title}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-semibold border ${
                    selectedCase.case_status === "OPEN"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                      : "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20"
                  }`}
                >
                  ● {selectedCase.case_status}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-0.5">
                <span>Opened {formatDate(selectedCase.opened_date)}</span>
                {selectedCase.closed_date && (
                  <span>• Closed {formatDate(selectedCase.closed_date)}</span>
                )}
                {selectedCase.practitioner && (
                  <span>
                    • Practitioner: {selectedCase.practitioner.first_name}{" "}
                    {selectedCase.practitioner.last_name}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedCase.case_status === "OPEN" && (
                <EditCaseDetailsDialog
                  caseId={selectedCase.id}
                  initialTitle={selectedCase.case_title}
                  initialDescription={selectedCase.case_description}
                />
              )}
              <Button asChild size="sm" className="gap-1.5 text-xs shrink-0">
                <Link
                  href={`/dashboard/client/${clientId}/case/${selectedCase.id}`}
                >
                  <span>Open Full Workspace</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>

          {selectedCase.case_description && (
            <div className="rounded-lg bg-muted/20 border border-border/50 p-3 text-xs leading-relaxed text-foreground whitespace-pre-wrap">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
                Case Description / Intake Notes
              </span>
              {selectedCase.case_description}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Diagnosis */}
            <div className="rounded-lg bg-muted/30 border border-border/50 p-3.5 space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Clinical Diagnosis
              </span>
              <p className="text-foreground leading-relaxed">
                {selectedCase.diagnosis || "No formal diagnosis documented."}
              </p>
            </div>

            {/* Treatment Goals */}
            <div className="rounded-lg bg-muted/30 border border-border/50 p-3.5 space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Treatment Plan & Goals
              </span>
              <p className="text-foreground leading-relaxed">
                {selectedCase.treatment_plan ||
                  "No treatment goals documented."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Clinical Notes Timeline for the selected case */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <span>Case Documentation & SOAP Notes ({caseNotes.length})</span>
          </h4>

          {selectedCase && (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="gap-1.5 text-xs"
            >
              <Link
                href={`/dashboard/client/${clientId}/case/${selectedCase.id}`}
              >
                <span>Add / Manage Notes</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
        </div>

        {caseNotes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center space-y-2">
            <FileText className="h-6 w-6 text-muted-foreground mx-auto" />
            <p className="text-xs font-medium text-foreground">
              No SOAP notes recorded for this case yet.
            </p>
            <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
              Clinical notes are created during or after appointments and locked after 24 hours to preserve medical-legal integrity.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {caseNotes.map((note) => {
              const isExpanded = expandedNoteIds.has(note.id);
              const appointmentDate = note.appointment?.appointment_date
                ? formatDate(note.appointment.appointment_date)
                : formatDate(note.created_at);

              return (
                <div
                  key={note.id}
                  className="rounded-xl border border-border bg-card p-4 shadow-xs transition-colors hover:border-primary/30 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleNote(note.id)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </button>

                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-foreground">
                            {note.note_title}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-0.2 text-[10px] font-semibold border ${
                              note.is_locked
                                ? "bg-muted text-muted-foreground border-border"
                                : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                            }`}
                          >
                            {note.is_locked ? (
                              <>
                                <Lock className="h-2.5 w-2.5" />
                                <span>Locked</span>
                              </>
                            ) : (
                              <>
                                <Unlock className="h-2.5 w-2.5" />
                                <span>Draft</span>
                              </>
                            )}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {appointmentDate}
                          </span>
                          {note.appointment?.service?.service_name && (
                            <span>
                              • {note.appointment.service.service_name}
                            </span>
                          )}
                          {selectedCase.practitioner && (
                            <span>
                              • Attending: {selectedCase.practitioner.first_name}{" "}
                              {selectedCase.practitioner.last_name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        asChild
                        className="h-7 px-2 text-xs gap-1"
                      >
                        <Link href={`/dashboard/appointment/${note.appointment_id}`}>
                          <span>View Note</span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      </Button>
                    </div>
                  </div>

                  {/* Expanded SOAP details preview */}
                  {isExpanded && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-border/50 text-xs">
                      <div className="rounded-md bg-muted/40 p-2.5 space-y-1">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                          S - Subjective
                        </span>
                        <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                          {note.subjective || "No subjective notes recorded."}
                        </p>
                      </div>

                      <div className="rounded-md bg-muted/40 p-2.5 space-y-1">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                          O - Objective
                        </span>
                        <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                          {note.objective || "No objective findings recorded."}
                        </p>
                      </div>

                      <div className="rounded-md bg-muted/40 p-2.5 space-y-1">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                          A - Assessment
                        </span>
                        <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                          {note.assessment || "No assessment documented."}
                        </p>
                      </div>

                      <div className="rounded-md bg-muted/40 p-2.5 space-y-1">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                          P - Plan
                        </span>
                        <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                          {note.plan || "No treatment plan documented."}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
