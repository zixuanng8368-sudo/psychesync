"use client";

import Link from "next/link";
import {
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  ShieldAlert,
  FileText,
  UserCheck,
  ExternalLink,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CaseItem } from "@/type/case";
import { ClinicalNoteItem } from "@/type/clinical-notes";
import { formatDate, formatFullName } from "@/util/formatter";
import { CloseCaseDialog } from "./close-case-dialog";
import { EditCaseDetailsDialog } from "./edit-case-details-dialog";
import { ClinicalFormulationsCard } from "./clinical-formulations-card";
import { CaseNotesTimeline } from "@/components/clinical-notes/case-notes-timeline";

interface CaseWorkspaceTabsProps {
  caseItem: CaseItem;
  notes: ClinicalNoteItem[];
  // Backwards compatibility props (optional)
  stats?: unknown;
  appointments?: unknown;
}

export function CaseWorkspaceTabs({
  caseItem,
  notes,
}: Readonly<CaseWorkspaceTabsProps>) {
  const isClosed = caseItem.case_status === "CLOSED";
  const clientName = formatFullName(
    caseItem.client?.first_name,
    caseItem.client?.middle_name,
    caseItem.client?.last_name,
  );

  const practitionerName = caseItem.practitioner
    ? formatFullName(
        caseItem.practitioner.first_name,
        caseItem.practitioner.middle_name,
        caseItem.practitioner.last_name,
      )
    : "Attending Practitioner";

  return (
    <div className="space-y-6">
      {/* 1. Closed Case Alert Banner */}
      {isClosed && (
        <div className="flex items-center gap-2.5 rounded-xl border border-zinc-500/20 bg-zinc-500/10 p-4 text-xs text-zinc-700 dark:text-zinc-300">
          <ShieldAlert className="h-5 w-5 shrink-0 text-zinc-600 dark:text-zinc-400" />
          <div>
            <p className="font-semibold text-sm">Case Closed & Permanently Discharged</p>
            <p className="text-muted-foreground mt-0.5">
              This episode of care was discharged on {formatDate(caseItem.closed_date)}. All clinical notes, treatment plans, and diagnostic formulations are locked as read-only.
            </p>
          </div>
        </div>
      )}

      {/* 2. Top Episode of Care Header Card */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Episode of Care
            </span>
            <h1 className="text-xl font-bold text-foreground mt-0.5">
              {caseItem.case_title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center rounded-sm px-2.5 py-1 text-xs font-semibold ${
                caseItem.case_status === "OPEN"
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                  : "bg-zinc-500/10 text-zinc-700 dark:text-zinc-400 border border-zinc-500/20"
              }`}
            >
              ● {caseItem.case_status}
            </span>

            {!isClosed && (
              <>
                <EditCaseDetailsDialog
                  caseId={caseItem.id}
                  initialTitle={caseItem.case_title}
                  initialDescription={caseItem.case_description}
                  isClosed={isClosed}
                />
                <CloseCaseDialog
                  caseId={caseItem.id}
                  caseTitle={caseItem.case_title}
                />
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs pt-1">
          <div>
            <span className="text-muted-foreground block text-[11px]">Opened Date</span>
            <span className="font-semibold text-foreground flex items-center gap-1 mt-0.5">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              {formatDate(caseItem.opened_date)}
            </span>
          </div>

          <div>
            <span className="text-muted-foreground block text-[11px]">Closed Date</span>
            <span className="font-semibold text-foreground flex items-center gap-1 mt-0.5">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              {caseItem.closed_date ? formatDate(caseItem.closed_date) : "Ongoing (Active)"}
            </span>
          </div>

          <div>
            <span className="text-muted-foreground block text-[11px]">Clinical Notes</span>
            <span className="font-semibold text-foreground flex items-center gap-1 mt-0.5">
              <FileText className="h-3.5 w-3.5 text-muted-foreground" />
              {notes.length} recorded {notes.length === 1 ? "note" : "notes"}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Column (2 Cols): Intake Summary, Clinical Formulations, and Clinical Notes Stream */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section A: Intake Summary & Presenting Problem */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
              Intake Summary & Presenting Problem
            </span>
            <div className="rounded-lg bg-muted/30 p-3.5 text-xs text-foreground leading-relaxed whitespace-pre-wrap">
              {caseItem.case_description ||
                "No presenting problem description was provided during intake."}
            </div>
          </div>

          {/* Section B: Clinical Formulations (Diagnosis & Treatment Plan Textareas) */}
          <ClinicalFormulationsCard
            caseId={caseItem.id}
            initialDiagnosis={caseItem.diagnosis}
            initialTreatmentPlan={caseItem.treatment_plan}
            isClosed={isClosed}
          />

          {/* Section C: Case Clinical Notes Stream */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                <h3 className="text-base font-semibold text-foreground">
                  Case Clinical Notes Stream
                </h3>
              </div>
              <span className="rounded-full bg-primary/10 text-primary px-2 py-0.5 text-xs font-semibold">
                {notes.length} {notes.length === 1 ? "Note" : "Notes"}
              </span>
            </div>

            <CaseNotesTimeline notes={notes} />
          </div>
        </div>

        {/* Right Sidebar Column (1 Col): Assigned Client & Attending Practitioner */}
        <div className="space-y-6">
          {/* Card 1: Assigned Client */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                <span>Assigned Client</span>
              </h4>

              <Button
                variant="ghost"
                size="sm"
                asChild
                className="h-6 px-2 text-xs text-primary hover:text-primary gap-1"
              >
                <Link href={`/dashboard/client/${caseItem.client_id}`}>
                  <span>Dossier</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </Button>
            </div>

            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12 border border-border shrink-0">
                <AvatarImage src={caseItem.client?.image || ""} alt={clientName} />
                <AvatarFallback className="font-bold text-sm bg-primary/10 text-primary">
                  {clientName.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-0.5 min-w-0">
                <p className="font-semibold text-sm text-foreground truncate">
                  {clientName}
                </p>
                <p className="text-xs text-muted-foreground">Client Record</p>
              </div>
            </div>

            <div className="space-y-2 text-xs border-t border-border pt-3">
              {caseItem.client?.email && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{caseItem.client.email}</span>
                </div>
              )}
              {caseItem.client?.phone_number && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <span>{caseItem.client.phone_number}</span>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Attending Practitioner */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="border-b border-border pb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-primary" />
                <span>Attending Practitioner</span>
              </h4>
            </div>

            <div className="space-y-1">
              <p className="font-semibold text-sm text-foreground">
                {practitionerName}
              </p>
              {caseItem.practitioner?.email && (
                <p className="text-xs text-muted-foreground">
                  {caseItem.practitioner.email}
                </p>
              )}
              <span className="inline-flex items-center rounded-sm bg-primary/10 text-primary px-2 py-0.5 text-[10px] font-semibold mt-1">
                Clinical Care Lead
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
