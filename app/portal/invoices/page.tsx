import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getClientInvoices } from "@/data-access/billing";
import { ClientInvoicesList } from "./_components/client-invoices-list";
import { Skeleton } from "@/components/ui/skeleton";

interface ClientInvoicesPageProps {
  searchParams: Promise<{
    status?: string;
  }>;
}

export default async function ClientInvoicesPage({
  searchParams,
}: Readonly<ClientInvoicesPageProps>) {
  const { userProfileId } = await requireRole(["CLIENT"]);
  const { status } = await searchParams;

  const invoices = await getClientInvoices(userProfileId);

  // Calculate financial overview
  const totalBilled = invoices.reduce((acc, i) => acc + (Number(i.total_amount) || 0), 0);
  const totalPaid = invoices
    .filter((i) => i.invoice_status === "PAID")
    .reduce((acc, i) => acc + (Number(i.total_amount) || 0), 0);
  const totalOutstanding = invoices
    .filter((i) => i.invoice_status === "ISSUED" || i.invoice_status === "DRAFT")
    .reduce((acc, i) => acc + (Number(i.total_amount) || 0), 0);

  const pendingCount = invoices.filter(
    (i) => i.invoice_status === "ISSUED" || i.invoice_status === "DRAFT"
  ).length;

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          My Invoices & Billing
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Review your consultation invoices, make online payments, and download receipts.
        </p>
      </div>

      <Suspense fallback={<InvoicesSkeleton />}>
        <ClientInvoicesList
          invoices={invoices}
          currentFilter={status || "ALL"}
          summary={{
            totalBilled,
            totalPaid,
            totalOutstanding,
            pendingCount,
          }}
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
      <Skeleton className="h-80 rounded-xl" />
    </div>
  );
}
