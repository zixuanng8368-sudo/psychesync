import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  settleToyyibPayPayment,
  recordFailedPaymentAttempt,
} from "@/lib/toyyibpay-settlement";
import { getToyyibPayTransactions } from "@/lib/toyyibpay";
import { formatInvoiceNumber } from "@/type/billing";

export async function POST(req: NextRequest) {
  try {
    const { invoiceId, billCode, statusId, transactionId } = await req.json();

    if (!invoiceId) {
      return NextResponse.json({ error: "invoiceId is required." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: invoice, error: invError } = await admin
      .from("invoice")
      .select("id, client_id, invoice_number, invoice_date, total_amount, invoice_status")
      .eq("id", invoiceId)
      .single();

    if (invError || !invoice) {
      return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    }

    const formattedInvoiceNo = formatInvoiceNumber(
      invoice.invoice_number,
      invoice.invoice_date
    );

    // If invoice is already confirmed as paid, return immediately
    if (invoice.invoice_status === "PAID") {
      return NextResponse.json({
        success: true,
        isPaid: true,
        invoiceNumber: invoice.invoice_number,
        formattedInvoiceNumber: formattedInvoiceNo,
      });
    }

    // Check status parameter returned from gateway redirect (1 = Success)
    if (statusId === "1" || statusId === 1) {
      // Cross-verify with getBillTransactions API if billCode is present
      let verifiedAmount = invoice.total_amount;
      let refNo = transactionId || billCode || "TP-RETURN-SUCCESS";

      if (billCode) {
        const transactions = await getToyyibPayTransactions(billCode);
        const successfulTx = transactions?.find(
          (t) => t.billpaymentStatus === "1"
        );
        if (successfulTx) {
          refNo = successfulTx.billpaymentInvoiceNo || refNo;
          verifiedAmount = parseFloat(successfulTx.billpaymentAmount) || verifiedAmount;
        }
      }

      await settleToyyibPayPayment({
        invoiceId,
        transactionRef: refNo,
        amountPaid: verifiedAmount,
        paymentMethod: "ONLINE_BANKING",
      });

      return NextResponse.json({
        success: true,
        isPaid: true,
        invoiceNumber: invoice.invoice_number,
        formattedInvoiceNumber: formattedInvoiceNo,
      });
    } else {
      // Payment unconfirmed, failed, or cancelled by client
      await recordFailedPaymentAttempt({
        invoiceId,
        transactionRef: transactionId || billCode || "TP-RETURN-FAILED",
        amountAttempted: invoice.total_amount,
      });

      return NextResponse.json({
        success: false,
        isPaid: false,
        invoiceNumber: invoice.invoice_number,
        formattedInvoiceNumber: formattedInvoiceNo,
        message: "Payment was not completed or cancelled.",
      });
    }
  } catch (err) {
    console.error("Error in verify-return endpoint:", err);
    return NextResponse.json(
      { error: "Internal verification error" },
      { status: 500 }
    );
  }
}
