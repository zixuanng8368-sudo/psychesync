"use client";

import { useState } from "react";
import {
  Folder,
  Stethoscope,
  Target,
  FileText,
  Activity,
} from "lucide-react";
import { CaseInfoCard } from "./case-info-card";
import { DiagnosisEditor } from "./diagnosis-editor";
import { TreatmentPlanEditor } from "./treatment-plan-editor";
import { CaseProgressHub } from "./case-progress-hub";
import { CaseNotesTimeline } from "@/components/clinical-notes/case-notes-timeline";
import {
  CaseAppointmentSummary,
  CaseItem,
  CaseProgressStats,
} from "@/type/case";
import { ClinicalNoteItem } from "@/type/clinical-notes";

interface CaseWorkspaceTabsProps {
  caseItem: CaseItem;
  stats: CaseProgressStats;
  appointments: CaseAppointmentSummary[];
  notes: ClinicalNoteItem[];
}

type TabType = "info" | "diagnosis" | "treatment" | "notes" | "progress";

export function CaseWorkspaceTabs({
  caseItem,
  stats,
  appointments,
  notes,
}: Readonly<CaseWorkspaceTabsProps>) {
  const [activeTab, setActiveTab] = useState<TabType>("info");
  const isClosed = caseItem.case_status === "CLOSED";

  const tabs: { key: TabType; label: string; icon: React.ElementType; badge?: string | number }[] = [
    { key: "info", label: "Case Information", icon: Folder },
    { key: "diagnosis", label: "Diagnosis", icon: Stethoscope },
    { key: "treatment", label: "Treatment Plan", icon: Target },
    { key: "notes", label: "Clinical Notes", icon: FileText, badge: notes.length },
    { key: "progress", label: "Case Progress", icon: Activity, badge: `${stats.attendanceRate}%` },
  ];

  return (
    <div className="space-y-6">
      {/* 5-Tab Navigation Bar */}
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
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    isActive
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div>
        {activeTab === "info" && (
          <CaseInfoCard caseItem={caseItem} />
        )}

        {activeTab === "diagnosis" && (
          <DiagnosisEditor
            caseId={caseItem.id}
            initialDiagnosis={caseItem.diagnosis}
            isClosed={isClosed}
          />
        )}

        {activeTab === "treatment" && (
          <TreatmentPlanEditor
            caseId={caseItem.id}
            initialTreatmentPlan={caseItem.treatment_plan}
            isClosed={isClosed}
          />
        )}

        {activeTab === "notes" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Case Clinical Notes Stream
                </h2>
                <p className="text-xs text-muted-foreground">
                  All structured SOAP session notes authored across this case&apos;s appointments.
                </p>
              </div>
            </div>
            <CaseNotesTimeline notes={notes} />
          </div>
        )}

        {activeTab === "progress" && (
          <CaseProgressHub
            stats={stats}
            appointments={appointments}
            caseId={caseItem.id}
            clientId={caseItem.client_id}
            clientName={
              `${caseItem.client?.first_name ?? ""} ${caseItem.client?.last_name ?? ""}`.trim() ||
              "Client"
            }
            isClosed={isClosed}
          />
        )}
      </div>
    </div>
  );
}
