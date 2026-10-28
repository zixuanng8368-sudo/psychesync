import Link from "next/link";
import {
  Clock,
  ArrowRight,
  Sparkles,
  BookOpen,
  Edit,
  ShieldAlert,
  Building2,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getAssessmentAssignments,
  getAssessmentTemplates,
} from "@/data-access/assessment";
import { getAccessibleClientsForPractitioner } from "@/data-access/client";
import { AssignAssessmentDialog } from "@/components/assessments/assign-assessment-dialog";
import { CancelAssessmentDialog } from "@/components/assessments/cancel-assessment-dialog";
import { formatFullName } from "@/util/formatter";

interface AssessmentsDashboardContentProps {
  userProfileId: string;
  role: "PRACTITIONER" | "ADMIN" | string;
}

export async function AssessmentsDashboardContent({
  userProfileId,
  role,
}: Readonly<AssessmentsDashboardContentProps>) {
  const isAdmin = role === "ADMIN";

  const [templatesRes, assignmentsRes, clientsRes] = await Promise.all([
    getAssessmentTemplates(),
    getAssessmentAssignments(),
    getAccessibleClientsForPractitioner(userProfileId),
  ]);

  const templates = templatesRes.data || [];
  const assignments = assignmentsRes.data || [];
  const clients = (clientsRes.data || []).map((c) => ({
    id: c.id,
    name: formatFullName(c.first_name, c.middle_name, c.last_name),
  }));

  // Classify templates:
  // 1. Standard Clinical Instruments (PHQ-9, DASS-21, GAD-7)
  const standardTemplates = templates.filter((t) => t.is_system);

  // 2. Clinic Templates (Authored by Clinic Administrators for all clinicians)
  const clinicTemplates = templates.filter(
    (t) => !t.is_system && t.creator?.role === "ADMIN"
  );

  // 3. Your Assessments (Authored by the current logged-in practitioner/admin)
  const yourTemplates = templates.filter(
    (t) => !t.is_system && t.practitioner_id === userProfileId
  );

  // 4. (For Admins only) Other practitioners' assessments
  const otherPractitionerTemplates = isAdmin
    ? templates.filter(
        (t) =>
          !t.is_system &&
          t.practitioner_id !== userProfileId &&
          t.creator?.role !== "ADMIN"
      )
    : [];

  const pendingAssignments = assignments.filter(
    (a) => a.status === "ASSIGNED" || a.status === "IN_PROGRESS"
  );
  const completedAssignments = assignments.filter(
    (a) => a.status === "SUBMITTED" || a.status === "REVIEWED"
  );

  return (
    <div className="space-y-8">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <span className="text-xs font-medium text-muted-foreground">
            Available Instruments
          </span>
          <div className="text-2xl font-bold mt-1">{templates.length}</div>
          <span className="text-[11px] text-muted-foreground">
            {standardTemplates.length} standard clinical, {templates.length - standardTemplates.length} custom
          </span>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <span className="text-xs font-medium text-muted-foreground">
            Pending Client Responses
          </span>
          <div className="text-2xl font-bold mt-1 text-amber-600">
            {pendingAssignments.length}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Awaiting client submission
          </span>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-xs">
          <span className="text-xs font-medium text-muted-foreground">
            Completed & Reviewed
          </span>
          <div className="text-2xl font-bold mt-1 text-emerald-600">
            {completedAssignments.length}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Ready for clinical interpretation
          </span>
        </div>
      </div>

      {/* Accessible Clients Guidance Banner */}
      {clients.length === 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300 flex items-start gap-3">
          <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold">Assignment Restricted: No Accessible Clients</div>
            <div>
              You can only assign clinical assessments to clients with whom you have an active or past case, or an appointment. Once a client is connected to you via a case or appointment, the assignment buttons will be enabled and the client will appear in your roster.
            </div>
          </div>
        </div>
      )}

      {/* 1. Standard Instruments Catalog */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold">Standard Clinical Instruments</h2>
          </div>
          <span className="text-xs text-muted-foreground">
            Psychometrically validated clinical measures
            {isAdmin && " • Admin Editable"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {standardTemplates.map((template) => (
            <div
              key={template.id}
              className="rounded-xl border bg-card p-5 flex flex-col justify-between shadow-xs hover:border-primary/40 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-primary/10 text-primary uppercase tracking-wider">
                    {template.category}
                  </span>
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>~{template.estimated_minutes}m</span>
                  </div>
                </div>

                <h3 className="font-semibold text-base leading-snug">
                  {template.title}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {template.description}
                </p>

                <div className="pt-1 text-[11px] text-muted-foreground font-mono">
                  {template.calculation_type === "SUBSCALE_ONLY"
                    ? "3 Subscales (Depression / Anxiety / Stress)"
                    : "Total Sum scoring"}
                </div>
              </div>

              {/* Direct Card Actions (Card-locked assignment) */}
              <div className="pt-4 mt-4 border-t flex items-center gap-2">
                <AssignAssessmentDialog
                  template={template}
                  clients={clients}
                />
                {isAdmin && (
                  <Button size="sm" variant="ghost" asChild className="text-xs gap-1">
                    <Link href={`/dashboard/assessments/${template.id}/edit`}>
                      <Edit className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Clinic Templates (Admin-added assessments available clinic-wide) */}
      {clinicTemplates.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <h2 className="text-base font-semibold">Clinic Templates</h2>
            </div>
            <span className="text-xs text-muted-foreground">
              Templates configured by Clinic Administrators
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {clinicTemplates.map((template) => (
              <div
                key={template.id}
                className="rounded-xl border bg-card p-5 flex flex-col justify-between shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-secondary text-secondary-foreground uppercase">
                      {template.category}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      {template.calculation_type}
                    </span>
                  </div>
                  <h3 className="font-semibold text-base">{template.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {template.description || "Clinic template configured by administrator."}
                  </p>
                  {template.formula && (
                    <div className="p-1.5 rounded bg-muted/40 font-mono text-[10px] text-muted-foreground truncate">
                      Formula: {template.formula}
                    </div>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t flex items-center gap-2">
                  <AssignAssessmentDialog
                    template={template}
                    clients={clients}
                  />
                  {isAdmin && (
                    <Button size="sm" variant="ghost" asChild className="text-xs gap-1">
                      <Link href={`/dashboard/assessments/${template.id}/edit`}>
                        <Edit className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Your Assessments (Practitioner's own created assessments) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold">Your Assessments</h2>
          </div>
          <span className="text-xs text-muted-foreground">
            Custom instruments created by you
          </span>
        </div>

        {yourTemplates.length === 0 ? (
          <div className="rounded-xl border bg-card p-6 text-center text-xs text-muted-foreground space-y-2">
            <p className="font-medium text-foreground">No custom assessments yet</p>
            <p>
              Create your own clinical questionnaires with custom point weights, categories, and formulas.
            </p>
            <Button size="sm" variant="outline" asChild className="mt-2 text-xs">
              <Link href="/dashboard/assessments/new">Create Your First Assessment</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {yourTemplates.map((template) => (
              <div
                key={template.id}
                className="rounded-xl border bg-card p-5 flex flex-col justify-between shadow-xs hover:border-primary/40 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-secondary text-secondary-foreground uppercase">
                      {template.category}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      {template.calculation_type}
                    </span>
                  </div>
                  <h3 className="font-semibold text-base">{template.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {template.description || "Custom practitioner assessment."}
                  </p>
                  {template.formula && (
                    <div className="p-1.5 rounded bg-muted/40 font-mono text-[10px] text-muted-foreground truncate">
                      Formula: {template.formula}
                    </div>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t flex items-center gap-2">
                  <AssignAssessmentDialog
                    template={template}
                    clients={clients}
                  />
                  <Button size="sm" variant="ghost" asChild className="text-xs gap-1">
                    <Link href={`/dashboard/assessments/${template.id}/edit`}>
                      <Edit className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. (For Admins only) Other Practitioners' Assessments */}
      {isAdmin && otherPractitionerTemplates.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-muted-foreground">
              Other Practitioners&apos; Assessments (Admin View)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {otherPractitionerTemplates.map((template) => (
              <div
                key={template.id}
                className="rounded-xl border bg-card p-5 flex flex-col justify-between shadow-xs opacity-90"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-muted uppercase">
                      {template.category}
                    </span>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      By {template.creator?.first_name} {template.creator?.last_name}
                    </span>
                  </div>
                  <h3 className="font-semibold text-base">{template.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {template.description || "Practitioner custom assessment."}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t flex items-center gap-2">
                  <AssignAssessmentDialog
                    template={template}
                    clients={clients}
                  />
                  <Button size="sm" variant="ghost" asChild className="text-xs gap-1">
                    <Link href={`/dashboard/assessments/${template.id}/edit`}>
                      <Edit className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Client Assessment Log Table */}
      <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
        <div className="p-5 border-b flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base">Client Assessment Log</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Review completed submissions and monitor pending assessments across all clients.
            </p>
          </div>
        </div>

        {assignments.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No assessments assigned yet. Click &quot;Assign to Client&quot; under any assessment to begin.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground border-b">
                <tr>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Assessment</th>
                  <th className="py-3 px-4">Assigned</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Mark / Interpretation</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y text-xs">
                {assignments.map((assignment) => {
                  const clientFullName = formatFullName(
                    assignment.client?.first_name,
                    assignment.client?.middle_name,
                    assignment.client?.last_name
                  );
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
                        <Link
                          href={`/dashboard/client/${assignment.client_id}`}
                          className="hover:underline flex items-center gap-1.5"
                        >
                          <User className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{clientFullName || "Client"}</span>
                        </Link>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-medium">
                          {assignment.template?.title || "Assessment"}
                        </span>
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
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold">
                              {resp.total_score}
                            </span>
                            <span className="text-[11px] text-muted-foreground truncate max-w-[200px]">
                              {resp.interpretation_summary || ""}
                            </span>
                          </div>
                        ) : assignment.status === "CANCELLED" ? (
                          <span className="text-xs text-muted-foreground italic">
                            Cancelled
                          </span>
                        ) : (
                          <span className="text-muted-foreground italic">
                            Awaiting response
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
                            clientName={clientFullName || "Client"}
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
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
