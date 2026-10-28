import { NextRequest, NextResponse } from "next/server";
import {
  settleToyyibPayPayment,
  recordFailedPaymentAttempt,
} from "@/data-mutate/billing";

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let status: string | null = null;
    let orderId: string | null = null;
    let refno: string | null = null;
    let amount: string | null = null;
    let billcode: string | null = null;

    if (contentType.includes("application/x-www-form-urlencoded")) {
      const formData = await req.formData();
      status = formData.get("status")?.toString() || formData.get("status_id")?.toString() || null;
      orderId = formData.get("order_id")?.toString() || null;
      refno = formData.get("refno")?.toString() || null;
      amount = formData.get("amount")?.toString() || null;
      billcode = formData.get("billcode")?.toString() || null;
    } else {
      const json = await req.json();
      status = json.status || json.status_id || null;
      orderId = json.order_id || null;
      refno = json.refno || null;
      amount = json.amount || null;
      billcode = json.billcode || null;
    }

    if (!orderId) {
      console.warn("ToyyibPay IPN received without order_id:", { status, billcode, refno });
      return new NextResponse("Missing order_id", { status: 400 });
    }

    const transactionRef = refno || billcode || "TOYYIB-UNKNOWN";
    const amountPaid = amount ? parseFloat(amount) : 0;

    if (status === "1") {
      // Payment Successful
      await settleToyyibPayPayment({
        invoiceId: orderId,
        transactionRef,
        amountPaid,
        paymentMethod: "ONLINE_BANKING",
      });
      return new NextResponse("OK", { status: 200 });
    } else {
      // Payment Failed / Aborted
      await recordFailedPaymentAttempt({
        invoiceId: orderId,
        transactionRef,
        amount: amountPaid,
      });
      return new NextResponse("RECORDED_FAILURE", { status: 200 });
    }
  } catch (err: unknown) {
    console.error("Error processing ToyyibPay webhook callback:", err);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
