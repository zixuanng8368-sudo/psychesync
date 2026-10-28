import { Sparkles, ClipboardList, BookOpen, Plus, Clock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function AssessmentsContentSkeleton() {
  return (
    <div className="space-y-8">
      {/* Metric Cards - Real Labels, Only Numbers Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <span className="text-xs font-medium text-muted-foreground">
            Available Instruments
          </span>
          <div className="mt-1">
            <Skeleton className="h-8 w-12" />
          </div>
          <span className="text-[11px] text-muted-foreground">
            Standard clinical and custom
          </span>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <span className="text-xs font-medium text-muted-foreground">
            Pending Client Responses
          </span>
          <div className="mt-1">
            <Skeleton className="h-8 w-12" />
          </div>
          <span className="text-[11px] text-muted-foreground">
            Awaiting client submission
          </span>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <span className="text-xs font-medium text-muted-foreground">
            Completed & Reviewed
          </span>
          <div className="mt-1">
            <Skeleton className="h-8 w-12" />
          </div>
          <span className="text-[11px] text-muted-foreground">
            Ready for clinical interpretation
          </span>
        </div>
      </div>

      {/* 1. Standard Clinical Instruments */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold">Standard Clinical Instruments</h2>
          </div>
          <span className="text-xs text-muted-foreground">
            Psychometrically validated clinical measures
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-border bg-card p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-4 w-12" />
                </div>
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-5/6" />
              </div>
              <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-8 w-24 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Your Assessments */}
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-border bg-card p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-4 w-12" />
                </div>
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-3.5 w-full" />
              </div>
              <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-8 w-24 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Assignment Log Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold">Assessment Assignments & Submissions Log</h2>
          </div>
        </div>

        <div className="w-full overflow-x-auto rounded-lg border border-border bg-card shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-6 py-3.5">Client</th>
                <th className="px-6 py-3.5">Assessment</th>
                <th className="px-6 py-3.5">Assigned</th>
                <th className="px-6 py-3.5">Due Date</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Score</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border animate-pulse">
              {Array.from({ length: 4 }).map((_, index) => (
                <tr key={index}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2.5">
                      <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                      <Skeleton className="h-4 w-28" />
                    </div>
                  </td>
                  <td className="px-6 py-4"><Skeleton className="h-4 w-36" /></td>
                  <td className="px-6 py-4"><Skeleton className="h-3.5 w-20" /></td>
                  <td className="px-6 py-4"><Skeleton className="h-3.5 w-20" /></td>
                  <td className="px-6 py-4"><Skeleton className="h-5 w-20 rounded-full" /></td>
                  <td className="px-6 py-4"><Skeleton className="h-4 w-12" /></td>
                  <td className="px-6 py-4 text-right"><Skeleton className="h-8 w-20 rounded-md ml-auto" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AssessmentsDashboardSkeleton() {
  return (
    <div className="w-full flex flex-col p-6 space-y-8">
      {/* Page Header - Real Text */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Clinical Assessments</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Administer validated instruments or build custom questionnaires with tailored scoring rules.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button disabled className="gap-2 opacity-70">
            <Plus className="h-4 w-4" />
            <span>Create Assessment</span>
          </Button>
        </div>
      </div>

      <AssessmentsContentSkeleton />
    </div>
  );
}

export function ClientAssessmentsContentSkeleton() {
  return (
    <div className="space-y-8">
      {/* Pending / To-Do Assessments */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold">To Complete</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border bg-card p-5 flex flex-col justify-between shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <Skeleton className="h-5 w-20 rounded" />
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <Skeleton className="h-3.5 w-12" />
                  </div>
                </div>

                <div>
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-3.5 w-full mt-1.5" />
                  <Skeleton className="h-3.5 w-2/3 mt-1" />
                </div>

                <div className="text-[11px] text-muted-foreground flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1">
                    <span>Assigned by:</span>
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <div className="flex items-center gap-1">
                    <span>Due:</span>
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t">
                <Button disabled className="w-full gap-2">
                  <span>Start Assessment</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Completed History Table */}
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
              <tbody className="divide-y text-xs animate-pulse">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <tr key={idx}>
                    <td className="py-3 px-4">
                      <Skeleton className="h-4 w-36" />
                    </td>
                    <td className="py-3 px-4">
                      <Skeleton className="h-3.5 w-28" />
                    </td>
                    <td className="py-3 px-4">
                      <Skeleton className="h-3.5 w-24" />
                    </td>
                    <td className="py-3 px-4">
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex justify-end">
                        <Skeleton className="h-8 w-24 rounded-md" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ClientAssessmentsPortalSkeleton() {
  return (
    <div className="w-full flex flex-col p-6 max-w-5xl mx-auto space-y-8">
      {/* Header - Real Text */}
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">My Assessments</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Complete questionnaires assigned by your mental health practitioner to support your care and progress.
        </p>
      </div>

      <ClientAssessmentsContentSkeleton />
    </div>
  );
}

export function AssessmentTakingSkeleton() {
  return (
    <div className="w-full flex flex-col p-6 max-w-3xl mx-auto space-y-6 animate-pulse">
      {/* Questionnaire Card Header */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-28 rounded-full" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
        <div className="space-y-1.5 pt-2">
          <div className="flex justify-between">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-10" />
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
        </div>
      </div>

      {/* Questions Stack */}
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-start gap-3">
              <Skeleton className="h-6 w-6 rounded-full shrink-0 mt-0.5" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-3.5 w-1/2" />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              {Array.from({ length: 4 }).map((_, optIdx) => (
                <Skeleton key={optIdx} className="h-10 rounded-lg" />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Skeleton className="h-10 w-28 rounded-md" />
        <Skeleton className="h-10 w-36 rounded-md" />
      </div>
    </div>
  );
}

export function SubmissionReviewSkeleton() {
  return (
    <div className="w-full flex flex-col p-6 max-w-5xl mx-auto space-y-6 animate-pulse">
      <div className="space-y-2">
        <Skeleton className="h-4 w-36" />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <Skeleton className="h-7 w-72" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-28 rounded-md" />
            <Skeleton className="h-8 w-32 rounded-md" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-7 w-24" />
        </div>
        <div className="space-y-1">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-7 w-32" />
        </div>
        <div className="space-y-1">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-28" />
        </div>
      </div>

      <div className="space-y-3">
        <Skeleton className="h-5 w-44" />
        <div className="rounded-xl border border-border bg-card divide-y divide-border">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-5 w-20 rounded-full shrink-0" />
              </div>
              <Skeleton className="h-3.5 w-1/3" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AssessmentBuilderSkeleton() {
  return (
    <div className="w-full flex flex-col p-6 max-w-7xl mx-auto space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Assessment Builder</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Design clinical instruments, configure question items, and customize scoring rubrics.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-24 rounded-md" />
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <Skeleton className="h-5 w-40" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-9 w-full rounded-md" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-9 w-full rounded-md" />
          </div>
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-20 w-full rounded-md" />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-8 w-36 rounded-md" />
        </div>

        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-16" />
            </div>
            <Skeleton className="h-9 w-full rounded-md" />
            <div className="space-y-2 pt-2">
              <Skeleton className="h-3.5 w-20" />
              <div className="grid grid-cols-2 gap-2">
                <Skeleton className="h-8 rounded-md" />
                <Skeleton className="h-8 rounded-md" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
