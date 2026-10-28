import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAllClinicInvoices, getClinicFinancialMetrics } from "@/data-access/billing";
import { InvoicesLedgerView } from "@/app/dashboard/invoices/_components/invoices-ledger-view";
import { Skeleton } from "@/components/ui/skeleton";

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
  const { search, status } = await searchParams;

  const [invoices, metrics] = await Promise.all([
    getAllClinicInvoices({
      search,
      status: status || "ALL",
    }),
    getClinicFinancialMetrics(),
  ]);

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      {/* Page Header */}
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

      <Suspense fallback={<InvoicesSkeleton />}>
        <InvoicesLedgerView
          invoices={invoices}
          metrics={metrics}
          currentSearch={search || ""}
          currentStatus={status || "ALL"}
          role="ADMIN"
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
