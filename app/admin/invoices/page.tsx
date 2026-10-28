import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAllClinicInvoices, getClinicFinancialMetrics } from "@/data-access/billing";
import { InvoicesLedgerView } from "@/app/dashboard/invoices/_components/invoices-ledger-view";
import { InvoicesLedgerSkeleton } from "@/components/invoices/invoices-skeleton";

interface AdminInvoicesPageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
  }>;
}

export default async function AdminInvoicesPage({
  searchParams,
}: Readonly<AdminInvoicesPageProps>) {
  await requireRole(["ADMIN"]);

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      {/* Page Header - Immediately visible without waiting for DB */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Clinic Invoices & Accounts Receivable
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Clinic-wide financial overview across all practitioners, clients, and services.
          </p>
        </div>
      </div>

      {/* Streaming Suspense Boundary */}
      <Suspense fallback={<InvoicesLedgerSkeleton />}>
        <AdminInvoicesContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AdminInvoicesContent({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const { search, status } = await searchParams;

  const [invoices, metrics] = await Promise.all([
    getAllClinicInvoices({
      search,
      status: status || "ALL",
    }),
    getClinicFinancialMetrics(),
  ]);

  return (
    <InvoicesLedgerView
      invoices={invoices}
      metrics={metrics}
      currentSearch={search || ""}
      currentStatus={status || "ALL"}
      role="ADMIN"
    />
  );
}
