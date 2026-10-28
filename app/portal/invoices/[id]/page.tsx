import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getInvoiceById } from "@/data-access/billing";
import { requireRole } from "@/lib/auth";
import { InvoiceDetailView } from "./_components/invoice-detail-view";
import { InvoiceDetailSkeleton } from "@/components/invoices/invoices-skeleton";

interface InvoiceDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function InvoiceDetailPage({
  params,
}: Readonly<InvoiceDetailPageProps>) {
  const { userProfileId, role } = await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
  const backLink = role === "CLIENT" ? "/portal/invoices" : "/dashboard/invoices";

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      {/* Back button - Rendered immediately */}
      <div>
        <Button variant="ghost" size="sm" asChild className="gap-2 text-xs">
          <Link href={backLink}>
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Invoices</span>
          </Link>
        </Button>
      </div>

      {/* Streaming Suspense Boundary */}
      <Suspense fallback={<InvoiceDetailSkeleton />}>
        <InvoiceDetailContent
          params={params}
          userProfileId={userProfileId}
          role={role}
        />
      </Suspense>
    </main>
  );
}

async function InvoiceDetailContent({
  params,
  userProfileId,
  role,
}: {
  params: Promise<{ id: string }>;
  userProfileId: string;
  role: "CLIENT" | "PRACTITIONER" | "ADMIN";
}) {
  const { id } = await params;
  const invoice = await getInvoiceById(id);

  if (!invoice) {
    notFound();
  }

  // Security check: Clients can only see their own invoices
  if (role === "CLIENT" && invoice.client_id && invoice.client_id !== userProfileId) {
    notFound();
  }

  return <InvoiceDetailView invoice={invoice} userRole={role} />;
}
