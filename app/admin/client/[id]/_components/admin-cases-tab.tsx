"use client";

import {
  Folder,
  Lock,
  User,
  Calendar,
  ShieldCheck,
  FileText,
} from "lucide-react";
import { ClientDossierCase } from "@/type/clients";
import { formatDate } from "@/util/formatter";

interface AdminCasesTabProps {
  cases: ClientDossierCase[];
}

export default function AdminCasesTab({
  cases,
}: Readonly<AdminCasesTabProps>) {
  return (
    <div className="space-y-6">
      {/* Privacy Banner */}
      <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="h-9 w-9 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
            <Lock className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider flex items-center gap-1.5">
              <span>Medical Confidentiality Wall</span>
              <span className="text-[10px] font-normal text-muted-foreground">
                (PDPA / HIPAA Protocol)
              </span>
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              In accordance with healthcare ethics and data privacy regulations, confidential SOAP psychotherapy notes and psychiatric formulations are restricted exclusively to treating practitioners. Administrative oversight is limited to case lifecycles, clinician assignments, and appointment logs.
            </p>
          </div>
        </div>
      </div>

      {/* Cases List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Folder className="h-4 w-4 text-primary" />
            <span>Clinical Cases ({cases.length})</span>
          </h3>
        </div>

        {cases.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-3">
            <FileText className="h-8 w-8 text-muted-foreground/60 mx-auto" />
            <p className="text-sm font-semibold text-foreground">
              No clinical cases registered for this client
            </p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Treating clinicians initiate cases during clinical intake consultations.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {cases.map((c) => {
              const isOpen = c.case_status === "OPEN";
              const practitionerName = c.practitioner
                ? `${c.practitioner.first_name} ${c.practitioner.last_name}`
                : "Assigned Clinician";

              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-3 transition-colors hover:border-primary/40"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <h4 className="text-base font-semibold text-foreground">
                          {c.case_title}
                        </h4>
                        <span
                          className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-semibold border ${
                            isOpen
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                              : "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20"
                          }`}
                        >
                          ● {c.case_status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-0.5">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Opened {formatDate(c.opened_date)}
                        </span>
                        {c.closed_date && (
                          <span>• Closed {formatDate(c.closed_date)}</span>
                        )}
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {practitionerName}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-md border border-border/50 shrink-0">
                      <Lock className="h-3 w-3 text-muted-foreground" />
                      <span>SOAP Notes Confidential</span>
                    </div>
                  </div>

                  {c.case_description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 pt-1 border-t border-border/50">
                      {c.case_description}
                    </p>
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
