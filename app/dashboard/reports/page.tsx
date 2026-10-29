import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getComprehensiveReportingData } from "@/data-access/reports";
import { ReportFilterBar } from "@/components/reports/report-filter-bar";
import { ReportKpiCards } from "@/components/reports/report-kpi-cards";
import { ReportTabs } from "@/components/reports/report-tabs";
import { ReportSkeleton } from "@/components/reports/report-skeleton";
import { ReportTimeRange } from "@/type/reports";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowRight, UserCheck } from "lucide-react";

interface PractitionerReportsPageProps {
  searchParams: Promise<{
    timeRange?: string;
  }>;
}

export default async function PractitionerReportsPage({
  searchParams,
}: Readonly<PractitionerReportsPageProps>) {
  // STRICT PRACTITIONER ENFORCEMENT:
  // Session must be PRACTITIONER role, and scoping is permanently locked to userProfileId.
  const { userProfileId } = await requireRole(["PRACTITIONER"]);

  const { timeRange } = await searchParams;
  const selectedTimeRange = (timeRange as ReportTimeRange) || "all";

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              My Clinical Practice Reports
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
              <UserCheck className="h-3 w-3" />
              <span>Practitioner Scoped</span>
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Personal caseload metrics, consultations completed, client demographics, and clinical earnings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild size="sm" variant="outline" className="gap-2 text-xs h-9">
            <Link href="/dashboard/invoices">
              <span>My Invoices</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Filter Bar (Clinician dropdown hidden, locked to self) */}
      <ReportFilterBar
        isAdmin={false}
        selectedTimeRange={selectedTimeRange}
        practitioners={[]}
      />

      {/* Suspense Streaming Content */}
      <Suspense
        key={`${selectedTimeRange}-${userProfileId}`}
        fallback={<ReportSkeleton />}
      >
        <PractitionerReportsContent
          timeRange={selectedTimeRange}
          practitionerProfileId={userProfileId}
        />
      </Suspense>
    </main>
  );
}

async function PractitionerReportsContent({
  timeRange,
  practitionerProfileId,
}: Readonly<{
  timeRange: ReportTimeRange;
  practitionerProfileId: string;
}>) {
  // Always query with the authenticated practitioner's userProfileId
  const data = await getComprehensiveReportingData({
    timeRange,
    practitionerId: practitionerProfileId,
  });

  return (
    <div className="space-y-6">
      {/* Top Metric Cards */}
      <ReportKpiCards data={data} />

      {/* Tabbed In-Depth Reports */}
      <ReportTabs data={data} isAdmin={false} />
    </div>
  );
}
