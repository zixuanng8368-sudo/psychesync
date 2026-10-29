import {
  FolderOpen,
  CheckCircle2,
  FileText,
  Activity,
  Layers,
} from "lucide-react";
import { ReportCaseMetrics } from "@/type/reports";

interface ReportCasesTabProps {
  cases: ReportCaseMetrics;
}

export function ReportCasesTab({ cases }: Readonly<ReportCasesTabProps>) {
  const total = cases.totalCases;
  const openPercent =
    total > 0 ? Math.round((cases.openCases / total) * 100) : 0;
  const closedPercent =
    total > 0 ? Math.round((cases.closedCases / total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Cases */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <FolderOpen className="h-4 w-4 text-primary" />
              <span>Total Counselling Cases</span>
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {cases.totalCases}
          </div>
          <p className="text-[11px] text-muted-foreground">Episodes of clinical care</p>
        </div>

        {/* Active Open Cases */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-primary">
            <span className="flex items-center gap-1.5">
              <Activity className="h-4 w-4" />
              <span>Open & Ongoing</span>
            </span>
            <span>{openPercent}%</span>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {cases.openCases}
          </div>
          <p className="text-[11px] text-muted-foreground">Patients currently receiving therapy</p>
        </div>

        {/* Closed / Resolved Cases */}
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              <span>Case Resolution Rate</span>
            </span>
            <span>{cases.resolutionRate}%</span>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {cases.closedCases}
          </div>
          <p className="text-[11px] text-muted-foreground">Successfully concluded episodes</p>
        </div>
      </div>

      {/* Diagnoses Distribution & Clinical Case Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Diagnoses / Clinical Presentations */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Clinical Presentation & Diagnoses
            </h2>
            <p className="text-xs text-muted-foreground">
              Most documented DSM-5 / ICD-11 categories in case plans
            </p>
          </div>

          {cases.topDiagnoses.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground border border-dashed rounded-lg">
              No formal diagnoses recorded in this scope.
            </div>
          ) : (
            <div className="space-y-3">
              {cases.topDiagnoses.map((diag) => {
                const pct =
                  cases.totalCases > 0
                    ? Math.round((diag.count / cases.totalCases) * 100)
                    : 0;
                return (
                  <div key={diag.diagnosis} className="space-y-1 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-foreground flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5 text-primary" />
                        <span>{diag.diagnosis}</span>
                      </span>
                      <span className="font-mono text-muted-foreground">
                        {diag.count} cases ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-primary/80 h-1.5 rounded-full transition-all"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Case Progression Overview Card */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Care Delivery Workflow
            </h2>
            <p className="text-xs text-muted-foreground">
              Standards for case management & progress tracking
            </p>
          </div>

          <div className="space-y-3 text-xs text-muted-foreground">
            <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-1">
              <div className="font-medium text-foreground flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-blue-600" />
                <span>Automated Case Provisioning</span>
              </div>
              <p>
                First-time client bookings automatically instantiate a primary case record
                to hold progress metrics, diagnostic tags, and SOAP session notes.
              </p>
            </div>

            <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-1">
              <div className="font-medium text-foreground flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-emerald-600" />
                <span>Longitudinal Assessment Tracking</span>
              </div>
              <p>
                Psychometric measures (PHQ-9, DASS-21, GAD-7) assigned to active cases
                record client symptom trajectory throughout the intervention period.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
