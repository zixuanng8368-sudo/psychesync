import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { PaymentReturnClient } from "./_components/payment-return-client";
import { Skeleton } from "@/components/ui/skeleton";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  settleToyyibPayPayment,
  recordFailedPaymentAttempt,
} from "@/lib/toyyibpay-settlement";
import { getToyyibPayTransactions } from "@/lib/toyyibpay";
import { formatInvoiceNumber } from "@/type/billing";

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

  let initialIsPaid = false;
  let initialFormattedNumber: string | null = null;
  let initialErrorMessage: string | null = null;

  // Server-side settlement if status_id is present
  try {
    const admin = createAdminClient();
    const { data: inv } = await admin
      .from("invoice")
      .select("id, client_id, invoice_number, invoice_date, total_amount, invoice_status")
      .eq("id", id)
      .single();

    if (inv) {
      initialFormattedNumber = formatInvoiceNumber(inv.invoice_number, inv.invoice_date);

      if (inv.invoice_status === "PAID") {
        initialIsPaid = true;
      } else if (query.status_id === "1" || query.status_id === "1") {
        // Successful payment returned from gateway
        let verifiedAmount = inv.total_amount;
        let refNo = query.transaction_id || query.billcode || "TP-RETURN-SUCCESS";

        if (query.billcode) {
          const transactions = await getToyyibPayTransactions(query.billcode);
          const successfulTx = transactions?.find(
            (t) => t.billpaymentStatus === "1"
          );
          if (successfulTx) {
            refNo = successfulTx.billpaymentInvoiceNo || refNo;
            verifiedAmount =
              parseFloat(successfulTx.billpaymentAmount) || verifiedAmount;
          }
        }

        const settleRes = await settleToyyibPayPayment({
          invoiceId: id,
          transactionRef: refNo,
          amountPaid: verifiedAmount,
          paymentMethod: "ONLINE_BANKING",
        });

        if (settleRes.success) {
          initialIsPaid = true;
        }
      } else if (query.status_id && query.status_id !== "1") {
        // Failed or aborted payment
        await recordFailedPaymentAttempt({
          invoiceId: id,
          transactionRef: query.transaction_id || query.billcode || "TP-RETURN-FAILED",
          amountAttempted: inv.total_amount,
        });
        initialIsPaid = false;
        initialErrorMessage =
          query.msg || "Payment was not completed or cancelled by the user.";
      }
    }
  } catch (err) {
    console.warn("Server-side return verification error:", err);
  }

  return (
    <main className="w-full flex flex-col p-6 items-center justify-center min-h-[70vh]">
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-lg rounded-2xl" />}>
        <PaymentReturnClient
          invoiceId={id}
          statusId={query.status_id}
          billCode={query.billcode}
          transactionId={query.transaction_id}
          msg={initialErrorMessage || query.msg}
          initialIsPaid={initialIsPaid}
          initialFormattedNumber={initialFormattedNumber}
        />
      </Suspense>
    </main>
  );
}
