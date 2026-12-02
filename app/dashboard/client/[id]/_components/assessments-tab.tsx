"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart2,
  LineChart as LineChartIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AssessmentAssignment,
  AssessmentTemplate,
  AssessmentTrendDataPoint,
} from "@/type/assessment";
import { AssignAssessmentDialog } from "@/components/assessments/assign-assessment-dialog";
import { CancelAssessmentDialog } from "@/components/assessments/cancel-assessment-dialog";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from "recharts";

interface AssessmentsTabProps {
  clientId: string;
  clientName: string;
  templates: AssessmentTemplate[];
  assignments: AssessmentAssignment[];
  trendData: AssessmentTrendDataPoint[];
  cases: { id: string; case_title: string }[];
}

export default function AssessmentsTab({
  clientId,
  clientName,
  templates,
  assignments,
  trendData,
  cases,
}: Readonly<AssessmentsTabProps>) {
  const formattedCases = cases.map((c) => ({ id: c.id, title: c.case_title }));

  // Get most recent completed submission for subscale inspection
  const latestCompleted = assignments.find(
    (a) => a.status === "SUBMITTED" || a.status === "REVIEWED"
  );
  const latestCategoryScores = latestCompleted?.response?.category_scores || {};
  const latestCategories = latestCompleted?.template?.categories || [];

  const subscaleChartData = latestCategories.map((cat) => ({
    name: cat.name,
    score: latestCategoryScores[cat.id] ?? 0,
  }));

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Assign */}
      <div className="rounded-xl border bg-card p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold">Clinical Assessments & Outcomes</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Administer validated questionnaires, monitor longitudinal symptom trajectory, and review itemized responses.
          </p>
        </div>
        <AssignAssessmentDialog
          templates={templates}
          clientId={clientId}
          clientName={clientName}
          cases={formattedCases}
          triggerText="Assign Assessment"
          triggerVariant="default"
          triggerClassName="gap-2 text-xs"
          triggerIcon
        />
      </div>

      {/* Longitudinal Trend Chart (if at least 1 completed assessment) */}
      {trendData.length > 0 && (
        <div className="rounded-xl border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <LineChartIcon className="h-4 w-4 text-primary" />
              <h3 className="font-semibold text-sm">Longitudinal Score Trajectory</h3>
            </div>
            <span className="text-xs text-muted-foreground">
              {trendData.length} evaluation{trendData.length > 1 ? "s" : ""} on record
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={trendData}
                margin={{ top: 10, right: 20, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(val, _name, item) => {
                    const payload = (item as { payload?: { severityLabel?: string; assessmentTitle?: string } } | undefined)?.payload;
                    return [
                      `${val ?? 0} pts (${payload?.severityLabel ?? ""})`,
                      payload?.assessmentTitle ?? "",
                    ];
                  }}
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="totalScore"
                  stroke="oklch(0.5 0.2 250)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "oklch(0.5 0.2 250)" }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Subscale Factor Profile (for DASS or multi-category instruments) */}
      {subscaleChartData.length > 1 && (
        <div className="rounded-xl border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart2 className="h-4 w-4 text-primary" />
              <h3 className="font-semibold text-sm">
                Latest Subscale Factor Profile ({latestCompleted?.template?.title})
              </h3>
            </div>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={subscaleChartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(val) => [`${val ?? 0} points`, "Score"]}
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                  {subscaleChartData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        index === 0
                          ? "oklch(0.5 0.15 250)"
                          : index === 1
                          ? "oklch(0.6 0.16 150)"
                          : "oklch(0.65 0.18 50)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Assignments & Submissions Log */}
      <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
        <div className="p-4 border-b">
          <h3 className="font-semibold text-sm">Assessment History Log</h3>
        </div>

        {assignments.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No assessments assigned to this client yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 font-semibold text-muted-foreground border-b">
                <tr>
                  <th className="py-2.5 px-4">Instrument</th>
                  <th className="py-2.5 px-4">Assigned</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Score / Interpretation</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {assignments.map((assignment) => {
                  const isSubmitted =
                    assignment.status === "SUBMITTED" ||
                    assignment.status === "REVIEWED";
                  const resp = assignment.response;

                  return (
                    <tr
                      key={assignment.id}
                      className="hover:bg-muted/20 transition-colors"
                    >
                      <td className="py-3 px-4 font-medium">
                        <div>
                          <span>
                            {assignment.template?.title || "Assessment"}
                          </span>
                          <span className="text-[10px] text-muted-foreground block uppercase">
                            {assignment.template?.category}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {new Date(assignment.assigned_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            assignment.status === "REVIEWED"
                              ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                              : assignment.status === "SUBMITTED"
                              ? "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                              : assignment.status === "CANCELLED"
                              ? "bg-zinc-500/10 text-zinc-600 border border-zinc-500/20"
                              : "bg-amber-500/10 text-amber-700 border border-amber-500/20"
                          }`}
                        >
                          {assignment.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {isSubmitted && resp ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-sm">
                              {resp.total_score}
                            </span>
                            <span className="text-muted-foreground truncate max-w-[180px]">
                              {resp.interpretation_summary || ""}
                            </span>
                          </div>
                        ) : assignment.status === "CANCELLED" ? (
                          <span className="text-muted-foreground text-xs italic">
                            Cancelled
                          </span>
                        ) : (
                          <span className="text-muted-foreground italic">
                            Pending client submission
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {isSubmitted && resp ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            asChild
                            className="h-7 text-xs gap-1"
                          >
                            <Link
                              href={`/dashboard/assessments/submissions/${resp.id}`}
                            >
                              <span>Review</span>
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          </Button>
                        ) : assignment.status === "ASSIGNED" || assignment.status === "IN_PROGRESS" ? (
                          <CancelAssessmentDialog
                            assignmentId={assignment.id}
                            assessmentTitle={assignment.template?.title || "Assessment"}
                            clientName={clientName}
                          />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
