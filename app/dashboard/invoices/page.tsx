import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAllClinicInvoices, getClinicFinancialMetrics } from "@/data-access/billing";
import { InvoicesLedgerView } from "./_components/invoices-ledger-view";
import { Skeleton } from "@/components/ui/skeleton";

interface PractitionerInvoicesPageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
  }>;
}

export default async function PractitionerInvoicesPage({
  searchParams,
}: Readonly<PractitionerInvoicesPageProps>) {
  const { userProfileId } = await requireRole(["PRACTITIONER", "ADMIN"]);
  const { search, status } = await searchParams;

  const [invoices, metrics] = await Promise.all([
    getAllClinicInvoices({
      search,
      status: status || "ALL",
      // Restrict practitioner to their assigned clients/appointments
      practitionerId: userProfileId,
    }),
    getClinicFinancialMetrics(),
  ]);

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Invoices & Billing
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Track consultation billables, issued invoices, and settlement status for your clients.
          </p>
        </div>
      </div>

      <Suspense fallback={<InvoicesSkeleton />}>
        <InvoicesLedgerView
          invoices={invoices}
          metrics={metrics}
          currentSearch={search || ""}
          currentStatus={status || "ALL"}
          role="PRACTITIONER"
        />
      </Suspense>
    </main>
  );
}

function InvoicesSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
