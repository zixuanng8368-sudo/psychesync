import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { AssessmentsContentSkeleton } from "@/components/assessments/assessment-skeleton";
import { AssessmentsDashboardContent } from "./_components/assessments-dashboard-content";

export default async function AssessmentsDashboardPage() {
  const { userProfileId, role } = await requireRole(["PRACTITIONER", "ADMIN"]);

  return (
    <main className="w-full flex flex-col p-6 space-y-8">
      {/* Page Header - Immediately visible without waiting for DB */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Clinical Assessments</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Administer validated instruments or build custom questionnaires with tailored scoring rules.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild className="gap-2">
            <Link href="/dashboard/assessments/new">
              <Plus className="h-4 w-4" />
              <span>Create Assessment</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Streaming Suspense Boundary */}
      <Suspense fallback={<AssessmentsContentSkeleton />}>
        <AssessmentsDashboardContent userProfileId={userProfileId} role={role as "PRACTITIONER" | "ADMIN"} />
      </Suspense>
    </main>
  );
}
