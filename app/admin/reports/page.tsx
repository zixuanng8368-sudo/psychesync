import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getComprehensiveReportingData } from "@/data-access/reports";
import { getPractitionersDropdownOptions } from "@/data-access/practitioner";
import { ReportFilterBar } from "@/components/reports/report-filter-bar";
import { ReportKpiCards } from "@/components/reports/report-kpi-cards";
import { ReportTabs } from "@/components/reports/report-tabs";
import { ReportSkeleton } from "@/components/reports/report-skeleton";
import { ReportTimeRange } from "@/type/reports";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowRight, ShieldCheck, User } from "lucide-react";

interface AdminReportsPageProps {
  searchParams: Promise<{
    timeRange?: string;
    practitionerId?: string;
  }>;
}

export default async function AdminReportsPage({
  searchParams,
}: Readonly<AdminReportsPageProps>) {
  await requireRole(["ADMIN"]);

  const { timeRange, practitionerId } = await searchParams;
  const selectedTimeRange = (timeRange as ReportTimeRange) || "all";
  const selectedPractitionerId =
    practitionerId && practitionerId !== "ALL" ? practitionerId : undefined;

  const practitioners = await getPractitionersDropdownOptions();

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Clinic Operations & Performance Reports
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
              <ShieldCheck className="h-3 w-3" />
              <span>Clinic-Wide Admin</span>
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Real-time financial performance, patient demographics, clinical case outcomes, and service volume.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild size="sm" variant="outline" className="gap-2 text-xs h-9">
            <Link href="/admin/invoices">
              <span>All Invoices</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <ReportFilterBar
        isAdmin={true}
        selectedTimeRange={selectedTimeRange}
        selectedPractitionerId={selectedPractitionerId}
        practitioners={practitioners}
      />

      {/* Suspense Streaming Content */}
      <Suspense
        key={`${selectedTimeRange}-${selectedPractitionerId || "ALL"}`}
        fallback={<ReportSkeleton />}
      >
        <AdminReportsContent
          timeRange={selectedTimeRange}
          practitionerId={selectedPractitionerId}
        />
      </Suspense>
    </main>
  );
}

async function AdminReportsContent({
  timeRange,
  practitionerId,
}: Readonly<{
  timeRange: ReportTimeRange;
  practitionerId?: string;
}>) {
  const data = await getComprehensiveReportingData({
    timeRange,
    practitionerId,
  });

  return (
    <div className="space-y-6">
      {/* Active Scope Notification Banner if filtered to specific clinician */}
      {data.scopedPractitioner && (
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-primary/20 bg-primary/5 text-xs">
          <div className="flex items-center gap-2 text-foreground font-medium">
            <User className="h-4 w-4 text-primary" />
            <span>
              Showing scoped analytics for <strong>{data.scopedPractitioner.name}</strong>
              {data.scopedPractitioner.specialization && (
                <span className="text-muted-foreground ml-1">
                  ({data.scopedPractitioner.specialization})
                </span>
              )}
            </span>
          </div>
          <span className="text-[11px] font-mono text-muted-foreground">
            Filter: {data.dateRangeLabel}
          </span>
        </div>
      )}

      {/* Top Metric Cards */}
      <ReportKpiCards data={data} />

      {/* Tabbed In-Depth Reports */}
      <ReportTabs data={data} isAdmin={true} />
    </div>
  );
}
