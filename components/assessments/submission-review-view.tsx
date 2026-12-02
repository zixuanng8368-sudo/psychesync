"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  Save,
  Loader2,
  BarChart2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { AssessmentResponse } from "@/type/assessment";
import { toast } from "sonner";
import { formatFullName } from "@/util/formatter";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface SubmissionReviewViewProps {
  response: AssessmentResponse;
}

export function SubmissionReviewView({ response }: Readonly<SubmissionReviewViewProps>) {
  const router = useRouter();
  const [isSubmitting, startSubmitting] = useTransition();

  const [feedback, setFeedback] = useState(response.practitioner_feedback || "");
  const [shareWithClient, setShareWithClient] = useState(
    response.share_with_client ?? false
  );

  const assignment = response.assignment;
  const template = assignment?.template;
  const client = assignment?.client;

  const clientName = formatFullName(
    client?.first_name,
    client?.middle_name,
    client?.last_name
  );

  // Prepare subscale chart data
  const categoryScores = response.category_scores || {};
  const categories = template?.categories || [];

  const chartData = categories.map((cat) => ({
    name: cat.name,
    score: categoryScores[cat.id] ?? 0,
    key: cat.id,
  }));

  const handleSaveReview = () => {
    startSubmitting(async () => {
      const fetchRes = await fetch(
        `/api/assessments/submissions/${response.id}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            feedback: feedback.trim() || null,
            shareWithClient,
          }),
        },
      );
      const res = await fetchRes.json();

      if (fetchRes.ok && res.success) {
        toast.success("Assessment review saved successfully.");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to save review.");
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Back button and page title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 -ml-2">
            <Link href="/dashboard/assessments">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Assessments</span>
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              Clinical Assessment Review
            </h1>
            <p className="text-xs text-muted-foreground">
              Submitted on{" "}
              {new Date(response.submitted_at).toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {client && (
            <Button variant="outline" size="sm" asChild className="text-xs gap-1.5">
              <Link href={`/dashboard/client/${client.id}`}>
                <User className="h-3.5 w-3.5" />
                <span>View Client Dossier</span>
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Overview Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Client Card */}
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <span className="text-xs text-muted-foreground font-medium">
            Client
          </span>
          <div className="text-base font-semibold mt-1">{clientName || "Client"}</div>
          <span className="text-[11px] text-muted-foreground">
            {client?.email || "No email"}
          </span>
        </div>

        {/* Instrument Card */}
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <span className="text-xs text-muted-foreground font-medium">
            Instrument
          </span>
          <div className="text-base font-semibold mt-1">
            {template?.title || "Assessment"}
          </div>
          <span className="text-[11px] text-muted-foreground uppercase tracking-wider">
            {template?.category || "General"}
          </span>
        </div>

        {/* Calculated Score / Mark */}
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <span className="text-xs text-muted-foreground font-medium">
            Calculated Mark
          </span>
          <div className="text-3xl font-bold font-mono text-primary mt-0.5">
            {response.total_score}
          </div>
          <span className="text-[11px] text-muted-foreground font-mono">
            {template?.calculation_type === "CUSTOM_FORMULA" && template.formula
              ? `Formula: ${template.formula}`
              : "Calculated result"}
          </span>
        </div>

        {/* Clinical Severity */}
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <span className="text-xs text-muted-foreground font-medium">
            Severity Classification
          </span>
          <div className="mt-1.5">
            <span
              className={`font-semibold px-2.5 py-1 rounded-full text-xs inline-block ${
                response.severity_level === "normal"
                  ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                  : response.severity_level === "mild"
                  ? "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                  : response.severity_level === "moderate"
                  ? "bg-amber-500/10 text-amber-700 border border-amber-500/20"
                  : "bg-destructive/10 text-destructive border border-destructive/20"
              }`}
            >
              {response.interpretation_summary || response.severity_level}
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground block mt-1.5">
            Objective decision-support metric
          </span>
        </div>
      </div>

      {/* Subscale Breakdown Graph (for multi-category instruments like DASS) */}
      {chartData.length > 1 && (
        <div className="rounded-xl border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart2 className="h-4 w-4 text-primary" />
              <h2 className="font-semibold text-sm">Dimensional Subscale Profile</h2>
            </div>
            <span className="text-xs text-muted-foreground">
              Scores per subscale factor
            </span>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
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
                  {chartData.map((entry, index) => (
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

      {/* Itemized Responses Table */}
      <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
        <div className="p-4 border-b">
          <h2 className="font-semibold text-sm">Itemized Client Responses</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Individual questions answered by the client and assigned weights.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 font-semibold text-muted-foreground border-b">
              <tr>
                <th className="py-2.5 px-4 w-12 text-center">#</th>
                <th className="py-2.5 px-4">Question Prompt</th>
                <th className="py-2.5 px-4 w-32">Subscale</th>
                <th className="py-2.5 px-4">Selected Response</th>
                <th className="py-2.5 px-4 w-20 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(response.items || []).map((item, idx) => {
                const q = item.question;
                const isCriticalItem =
                  q?.critical_alert_threshold != null &&
                  item.score_awarded >= q.critical_alert_threshold;

                return (
                  <tr
                    key={item.id || idx}
                    className={`transition-colors ${
                      isCriticalItem
                        ? "bg-amber-500/5 hover:bg-amber-500/10"
                        : "hover:bg-muted/20"
                    }`}
                  >
                    <td className="py-2.5 px-4 text-center font-mono text-muted-foreground">
                      {q?.question_order || idx + 1}
                    </td>
                    <td className="py-2.5 px-4 font-medium">
                      <span>{q?.prompt || "Question"}</span>
                      {isCriticalItem && (
                        <span className="ml-2 text-[10px] font-semibold text-amber-700 bg-amber-500/15 px-1.5 py-0.5 rounded">
                          Clinician Notice (Threshold &ge; {q?.critical_alert_threshold})
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      {item.subscale_id ? (
                        <span className="px-2 py-0.5 rounded bg-muted text-[11px] font-mono">
                          {item.subscale_id}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 font-medium">
                      {item.selected_option_label ||
                        item.text_response ||
                        `Option ${item.selected_option_index}`}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold">
                      {item.score_awarded}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Practitioner Review & Feedback Section */}
      <div className="rounded-xl border bg-card p-5 shadow-xs space-y-4">
        <h2 className="font-semibold text-sm">
          Practitioner Impressions & Client Sharing
        </h2>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium block mb-1">
              Clinical Interpretation Notes
            </label>
            <Textarea
              placeholder="Record your clinical formulation, symptom impressions, and treatment considerations..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={4}
              className="text-sm"
            />
          </div>

          {/* Clinician-controlled sharing toggle */}
          <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
            <div className="space-y-0.5">
              <span className="text-xs font-medium block">
                Share Assessment Summary with Client
              </span>
              <span className="text-[11px] text-muted-foreground block">
                When enabled, the client can view their score summary and your feedback in the Client Portal.
              </span>
            </div>
            <Switch
              checked={shareWithClient}
              onCheckedChange={setShareWithClient}
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSaveReview}
              disabled={isSubmitting}
              className="gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Save & Sign Off Review</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
