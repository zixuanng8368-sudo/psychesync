import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { PaymentReturnClient } from "./_components/payment-return-client";
import { Skeleton } from "@/components/ui/skeleton";

interface PaymentReturnPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    status_id?: string;
    billcode?: string;
    order_id?: string;
    msg?: string;
    transaction_id?: string;
  }>;
}

export default async function PaymentReturnPage({
  params,
  searchParams,
}: Readonly<PaymentReturnPageProps>) {
  await requireRole(["CLIENT", "PRACTITIONER", "ADMIN"]);
  const { id } = await params;
  const query = await searchParams;

  return (
    <main className="w-full flex flex-col p-6 items-center justify-center min-h-[70vh]">
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-lg rounded-2xl" />}>
        <PaymentReturnClient
          invoiceId={id}
          statusId={query.status_id}
          billCode={query.billcode}
          transactionId={query.transaction_id}
          msg={query.msg}
        />
      </Suspense>
    </main>
  );
}
