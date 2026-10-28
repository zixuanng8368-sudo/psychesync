import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAllClinicInvoices, getClinicFinancialMetrics } from "@/data-access/billing";
import { InvoicesLedgerView } from "./_components/invoices-ledger-view";
import { InvoicesLedgerSkeleton } from "@/components/invoices/invoices-skeleton";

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

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      {/* Page Header - Immediately visible without waiting for DB */}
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

      {/* Streaming Suspense Boundary */}
      <Suspense fallback={<InvoicesLedgerSkeleton />}>
        <PractitionerInvoicesContent
          userProfileId={userProfileId}
          searchParams={searchParams}
        />
      </Suspense>
    </main>
  );
}

async function PractitionerInvoicesContent({
  userProfileId,
  searchParams,
}: {
  userProfileId: string;
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const { search, status } = await searchParams;

  const [invoices, metrics] = await Promise.all([
    getAllClinicInvoices({
      search,
      status: status || "ALL",
      // Restrict practitioner to their assigned clients/appointments
      practitionerId: userProfileId,
    }),
    getClinicFinancialMetrics(userProfileId),
  ]);

  return (
    <InvoicesLedgerView
      invoices={invoices}
      metrics={metrics}
      currentSearch={search || ""}
      currentStatus={status || "ALL"}
      role="PRACTITIONER"
    />
  );
}
