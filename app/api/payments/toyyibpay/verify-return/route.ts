import { NextRequest, NextResponse } from "next/server";
import { getInvoiceById } from "@/data-access/billing";
import {
  settleToyyibPayPayment,
  recordFailedPaymentAttempt,
} from "@/data-mutate/billing";
import { getToyyibPayTransactions } from "@/lib/toyyibpay";

export async function POST(req: NextRequest) {
  try {
    const { invoiceId, billCode, statusId, transactionId } = await req.json();

    if (!invoiceId) {
      return NextResponse.json({ error: "invoiceId is required." }, { status: 400 });
    }

    const invoice = await getInvoiceById(invoiceId);
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    }

    // If invoice is already confirmed as paid, return immediately
    if (invoice.invoice_status === "PAID") {
      return NextResponse.json({
        success: true,
        isPaid: true,
        invoiceNumber: invoice.invoice_number,
      });
    }

    // Check status parameter returned from gateway redirect
    if (statusId === "1" || statusId === 1) {
      // Cross-verify with getBillTransactions API if billCode is present
      let verifiedAmount = invoice.total_amount;
      let refNo = transactionId || billCode || "TP-RETURN-SUCCESS";

      if (billCode) {
        const transactions = await getToyyibPayTransactions(billCode);
        if (transactions && transactions.length > 0) {
          const match = transactions[0];
          verifiedAmount = parseFloat(match.billpaymentAmount) || invoice.total_amount;
          refNo = match.billpaymentInvoiceNo || match.billExternalReferenceNo || refNo;
        }
      }

      await settleToyyibPayPayment({
        invoiceId: invoice.id,
        transactionRef: refNo,
        amountPaid: verifiedAmount,
        paymentMethod: "ONLINE_BANKING",
      });

      return NextResponse.json({
        success: true,
        isPaid: true,
        invoiceNumber: invoice.invoice_number,
      });
    } else {
      // Payment failed or was cancelled by user
      if (billCode) {
        await recordFailedPaymentAttempt({
          invoiceId: invoice.id,
          transactionRef: billCode,
          amount: invoice.total_amount,
        });
      }

      return NextResponse.json({
        success: true,
        isPaid: false,
        error: "Payment was not completed or was cancelled.",
      });
    }
  } catch (err: unknown) {
    console.error("API error verifying ToyyibPay return:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal verification error." },
      { status: 500 }
    );
  }
}
