import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getClientInvoices } from "@/data-access/billing";
import { ClientInvoicesList } from "./_components/client-invoices-list";
import { ClientInvoicesSkeleton } from "@/components/invoices/invoices-skeleton";

interface ClientInvoicesPageProps {
  searchParams: Promise<{
    status?: string;
  }>;
}

export default async function ClientInvoicesPage({
  searchParams,
}: Readonly<ClientInvoicesPageProps>) {
  const { userProfileId } = await requireRole(["CLIENT"]);

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      {/* Page Header - Immediately visible without waiting for DB */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          My Invoices & Billing
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
            Review your consultation invoices, make online payments, and download receipts.
        </p>
      </div>

      {/* Streaming Suspense Boundary */}
      <Suspense fallback={<ClientInvoicesSkeleton />}>
        <ClientInvoicesContent
          userProfileId={userProfileId}
          searchParams={searchParams}
        />
      </Suspense>
    </main>
  );
}

async function ClientInvoicesContent({
  userProfileId,
  searchParams,
}: {
  userProfileId: string;
  searchParams: Promise<{ status?: string }>;
}) {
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
  );
}
