import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { ClientAssessmentsContentSkeleton } from "@/components/assessments/assessment-skeleton";
import { PortalAssessmentsContent } from "./_components/portal-assessments-content";

export default async function ClientAssessmentsPortalPage() {
  await requireRole(["CLIENT"]);

  return (
    <main className="w-full flex flex-col p-6 max-w-5xl mx-auto space-y-8">
      {/* Page Header - Immediately visible */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Assessments</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Complete questionnaires assigned by your mental health practitioner to support your care and progress.
        </p>
      </div>

      {/* Streaming Suspense Boundary */}
      <Suspense fallback={<ClientAssessmentsContentSkeleton />}>
        <PortalAssessmentsContent />
      </Suspense>
    </main>
  );
}
