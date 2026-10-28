"use client";

import {
  Calendar,
  Clock,
  User,
  Phone,
  Mail,
  ShieldAlert,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CaseItem } from "@/type/case";
import { formatDate, formatFullName } from "@/util/formatter";
import { CloseCaseDialog } from "./close-case-dialog";
import { EditCaseDetailsDialog } from "./edit-case-details-dialog";

interface CaseInfoCardProps {
  caseItem: CaseItem;
  onCaseUpdated?: () => void;
}

export function CaseInfoCard({
  caseItem,
  onCaseUpdated,
}: Readonly<CaseInfoCardProps>) {
  const isClosed = caseItem.case_status === "CLOSED";
  const clientName = formatFullName(
    caseItem.client?.first_name,
    caseItem.client?.middle_name,
    caseItem.client?.last_name,
  );

  return (
    <div className="space-y-6">
      {/* Top Banner if Closed */}
      {isClosed && (
        <div className="flex items-center gap-2.5 rounded-xl border border-zinc-500/20 bg-zinc-500/10 p-4 text-xs text-zinc-700 dark:text-zinc-300">
          <ShieldAlert className="h-5 w-5 shrink-0 text-zinc-600 dark:text-zinc-400" />
          <div>
            <p className="font-semibold text-sm">Case Closed & Permanently Archived</p>
            <p className="text-muted-foreground mt-0.5">
              This episode of care was discharged on {formatDate(caseItem.closed_date)}. All clinical notes, treatment plans, and diagnostic formulations are locked in read-only mode.
            </p>
          </div>
        </div>
      )}

      {/* Main Metadata Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left 2 Cols: Case Summary & Presenting Issues */}
        <div className="md:col-span-2 space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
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
                      onCaseUpdated={onCaseUpdated}
                    />
                    <CloseCaseDialog
                      caseId={caseItem.id}
                      caseTitle={caseItem.case_title}
                      onClosed={onCaseUpdated}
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
                  {caseItem.closed_date ? formatDate(caseItem.closed_date) : "Ongoing"}
                </span>
              </div>

              <div>
                <span className="text-muted-foreground block text-[11px]">Total Appointments</span>
                <span className="font-semibold text-foreground block mt-0.5">
                  {caseItem.total_appointments ?? 0} sessions
                </span>
              </div>
            </div>

            {/* Presenting Problem */}
            <div className="space-y-1.5 pt-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Intake Summary & Presenting Problem
              </span>
              <div className="rounded-lg bg-muted/30 p-3.5 text-xs text-foreground leading-relaxed whitespace-pre-wrap">
                {caseItem.case_description ||
                  "No presenting problem description was provided during intake."}
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Client Profile Card */}
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              <span>Assigned Client</span>
            </h2>

            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12 border border-border">
                <AvatarImage src={caseItem.client?.image || ""} />
                <AvatarFallback className="font-bold text-sm bg-primary/10 text-primary">
                  {clientName.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-0.5">
                <p className="font-semibold text-sm text-foreground">{clientName}</p>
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
        </div>
      </div>
    </div>
  );
}
