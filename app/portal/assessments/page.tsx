import Link from "next/link";
import {
  ClipboardList,
  Clock,
  CheckCircle,
  ArrowRight,
  Calendar,
  AlertCircle,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAssessmentAssignments } from "@/data-access/assessment";
import { requireRole } from "@/lib/auth";
import { formatFullName } from "@/util/formatter";

export default async function ClientAssessmentsPortalPage() {
  await requireRole(["CLIENT"]);

  const { data: assignments } = await getAssessmentAssignments();
  const allAssignments = assignments || [];

  const pending = allAssignments.filter(
    (a) => a.status === "ASSIGNED" || a.status === "IN_PROGRESS"
  );
  const completed = allAssignments.filter(
    (a) => a.status === "SUBMITTED" || a.status === "REVIEWED"
  );

  return (
    <main className="w-full flex flex-col p-6 max-w-5xl mx-auto space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Assessments</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Complete questionnaires assigned by your mental health practitioner to support your care and progress.
        </p>
      </div>

      {/* Pending / To-Do Assessments */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold">To Complete ({pending.length})</h2>
          </div>
        </div>

        {pending.length === 0 ? (
          <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground shadow-xs">
            <CheckCircle className="h-8 w-8 text-emerald-500 mx-auto mb-2 opacity-80" />
            <p className="font-medium text-foreground">You are all caught up!</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              No pending questionnaires assigned at this time.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pending.map((assignment) => {
              const practitionerName = formatFullName(
                assignment.practitioner?.first_name,
                assignment.practitioner?.middle_name,
                assignment.practitioner?.last_name
              );
              const template = assignment.template;

              return (
                <div
                  key={assignment.id}
                  className="rounded-xl border bg-card p-5 flex flex-col justify-between shadow-xs hover:border-primary/40 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-primary/10 text-primary uppercase tracking-wider">
                        {template?.category || "General"}
                      </span>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>~{template?.estimated_minutes || 5} min</span>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-base leading-snug">
                        {template?.title || "Clinical Assessment"}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {template?.description ||
                          "Questionnaire assigned by your practitioner."}
                      </p>
                    </div>

                    {assignment.practitioner_notes && (
                      <div className="p-2.5 rounded-lg bg-muted/40 border text-xs text-muted-foreground">
                        <span className="font-semibold block text-foreground mb-0.5">
                          Note from {practitionerName || "Practitioner"}:
                        </span>
                        {assignment.practitioner_notes}
                      </div>
                    )}

                    <div className="text-[11px] text-muted-foreground flex items-center justify-between pt-1">
                      <span>Assigned by: {practitionerName || "Therapist"}</span>
                      {assignment.due_date && (
                        <span className="font-medium text-foreground">
                          Due: {new Date(assignment.due_date).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t">
                    <Button asChild className="w-full gap-2">
                      <Link href={`/portal/assessments/${assignment.id}/take`}>
                        <span>Start Assessment</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Completed History */}
      {completed.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Completed History</h2>
          </div>

          <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground border-b">
                  <tr>
                    <th className="py-3 px-4">Assessment</th>
                    <th className="py-3 px-4">Practitioner</th>
                    <th className="py-3 px-4">Completed Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-xs">
                  {completed.map((assignment) => {
                    const practitionerName = formatFullName(
                      assignment.practitioner?.first_name,
                      assignment.practitioner?.middle_name,
                      assignment.practitioner?.last_name
                    );
                    const resp = assignment.response;

                    return (
                      <tr key={assignment.id} className="hover:bg-muted/20">
                        <td className="py-3 px-4 font-medium">
                          {assignment.template?.title || "Assessment"}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground">
                          {practitionerName || "Practitioner"}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground">
                          {assignment.completed_at
                            ? new Date(assignment.completed_at).toLocaleDateString()
                            : "Completed"}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            {assignment.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {resp?.share_with_client ? (
                            <span className="font-semibold text-primary">
                              Score: {resp.total_score} ({resp.interpretation_summary})
                            </span>
                          ) : (
                            <span className="text-muted-foreground italic">
                              Submitted to practitioner
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
