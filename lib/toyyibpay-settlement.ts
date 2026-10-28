import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createInAppNotificationServer } from "@/data-access/notification";
import { NotificationType } from "@/type/notification";
import { BillingMutationResult } from "@/data-mutate/billing";
import { formatInvoiceNumber } from "@/type/billing";

/**
 * Helper to dispatch notification under server environment
 */
async function sendServerNotification(
  userId: string,
  title: string,
  message: string,
  link: string
) {
  try {
    const notifRes = await createInAppNotificationServer({
      userId,
      title,
      message,
      notificationType: NotificationType.BILLING,
      link,
    });
    if (notifRes.success) return;
  } catch {
    // Fallback if no user cookie session is available (e.g. background webhook)
  }

  try {
    const admin = createAdminClient();
    await admin.from("notification").insert({
      user_id: userId,
      title,
      message,
      notification_type: "BILLING",
      link,
      is_read: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  } catch (err) {
    console.warn("Could not dispatch server payment notification:", err);
  }
}

/**
 * Authoritatively settles an invoice via ToyyibPay online gateway (Webhook or Return URL).
 * Dispatches notifications to BOTH client and practitioner on success.
 */
export async function settleToyyibPayPayment(params: {
  invoiceId: string;
  transactionRef: string;
  amountPaid: number;
  paymentMethod?: "ONLINE_BANKING" | "CARD";
}): Promise<BillingMutationResult<{ alreadyPaid: boolean }>> {
  try {
    const admin = createAdminClient();

    // 1. Fetch invoice with date and status
    const { data: invoice, error: invError } = await admin
      .from("invoice")
      .select("id, client_id, invoice_number, invoice_date, total_amount, invoice_status")
      .eq("id", params.invoiceId)
      .single();

    if (invError || !invoice) {
      return { success: false, error: "Invoice not found." };
    }

    if (invoice.invoice_status === "PAID") {
      return { success: true, data: { alreadyPaid: true } };
    }

    // 2. Insert payment record
    const { error: payError } = await admin.from("payment").insert({
      invoice_id: invoice.id,
      amount_paid: params.amountPaid,
      payment_method: params.paymentMethod || "ONLINE_BANKING",
      transaction_reference: params.transactionRef,
      payment_status: "COMPLETED",
    });

    if (payError) {
      console.error("Failed to record ToyyibPay payment:", payError);
      return { success: false, error: "Failed to insert payment record." };
    }

    // 3. Mark invoice as PAID
    await admin
      .from("invoice")
      .update({
        invoice_status: "PAID",
        updated_at: new Date().toISOString(),
      })
      .eq("id", invoice.id);

    // 4. Mark attached appointments as BILLED
    const { data: lineItems } = await admin
      .from("invoice_item")
      .select("appointment_id, appointment:appointment(practitioner_id, client_id)")
      .eq("invoice_id", invoice.id);

    const apptIds = (lineItems || [])
      .map((i) => i.appointment_id)
      .filter((id): id is string => Boolean(id));

    if (apptIds.length > 0) {
      await admin
        .from("appointment")
        .update({ billing_status: "BILLED" })
        .in("id", apptIds);
    }

    // 5. Resolve target client id and practitioner id
    const targetClientId =
      invoice.client_id ||
      (lineItems?.[0] as unknown as { appointment?: { client_id?: string } })
        ?.appointment?.client_id;

    let targetPractitionerId = (
      lineItems?.[0] as unknown as { appointment?: { practitioner_id?: string } }
    )?.appointment?.practitioner_id;

    // Fallback: If no direct appointment line item, find assigned practitioner from active case
    if (!targetPractitionerId && targetClientId) {
      const { data: clientCase } = await admin
        .from("case")
        .select("practitioner_id")
        .eq("client_id", targetClientId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (clientCase?.practitioner_id) {
        targetPractitionerId = clientCase.practitioner_id;
      }
    }

    const formattedInvoiceNum = formatInvoiceNumber(
      invoice.invoice_number,
      invoice.invoice_date
    );

    // 6. Send SUCCESS notification to CLIENT
    if (targetClientId) {
      await sendServerNotification(
        targetClientId,
        "Online Payment Successful",
        `Your payment of MYR ${params.amountPaid.toFixed(2)} for ${formattedInvoiceNum} has been confirmed. Thank you!`,
        `/portal/invoices/${invoice.id}`
      );
    }

    // 7. Send SUCCESS notification to PRACTITIONER
    if (targetPractitionerId) {
      await sendServerNotification(
        targetPractitionerId,
        `${formattedInvoiceNum} Paid Online`,
        `Client has settled invoice ${formattedInvoiceNum} for MYR ${params.amountPaid.toFixed(2)} via ToyyibPay online payment.`,
        `/dashboard/invoices`
      );
    }

    return { success: true, data: { alreadyPaid: false } };
  } catch (err: unknown) {
    console.error("Exception in settleToyyibPayPayment:", err);
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "Unexpected error during online settlement.",
    };
  }
}

/**
 * Records a failed/aborted payment attempt and dispatches notification to CLIENT.
 */
export async function recordFailedPaymentAttempt(params: {
  invoiceId: string;
  transactionRef: string;
  amountAttempted: number;
}): Promise<BillingMutationResult> {
  try {
    const admin = createAdminClient();

    // 1. Fetch invoice to ensure valid target
    const { data: invoice } = await admin
      .from("invoice")
      .select("id, client_id, invoice_number, invoice_date, total_amount, invoice_status")
      .eq("id", params.invoiceId)
      .single();

    if (!invoice) {
      return { success: false, error: "Invoice not found." };
    }

    // If the invoice is already paid, do not log a failure or notify
    if (invoice.invoice_status === "PAID") {
      return { success: true };
    }

    // 2. Insert failed payment record
    await admin.from("payment").insert({
      invoice_id: invoice.id,
      amount_paid: params.amountAttempted || invoice.total_amount,
      payment_method: "ONLINE_BANKING",
      transaction_reference: params.transactionRef,
      payment_status: "FAILED",
    });

    // 3. Resolve target client id
    let targetClientId = invoice.client_id;
    if (!targetClientId) {
      const { data: items } = await admin
        .from("invoice_item")
        .select("appointment:appointment(client_id)")
        .eq("invoice_id", invoice.id)
        .limit(1);
      targetClientId = (
        items?.[0] as unknown as { appointment?: { client_id?: string } }
      )?.appointment?.client_id || null;
    }

    // 4. Send FAILURE notification to CLIENT (with deduplication window of 60s)
    if (targetClientId) {
      const formattedInvoiceNum = formatInvoiceNumber(
        invoice.invoice_number,
        invoice.invoice_date
      );

      const oneMinuteAgo = new Date(Date.now() - 60000).toISOString();
      const { data: recentNotifs } = await admin
        .from("notification")
        .select("id")
        .eq("user_id", targetClientId)
        .eq("notification_type", "BILLING")
        .like("title", "%Payment Failed%")
        .gte("created_at", oneMinuteAgo)
        .limit(1);

      if (!recentNotifs || recentNotifs.length === 0) {
        await sendServerNotification(
          targetClientId,
          "Online Payment Failed",
          `Your payment attempt of MYR ${(params.amountAttempted || invoice.total_amount).toFixed(2)} for ${formattedInvoiceNum} was unsuccessful or cancelled. Please try again.`,
          `/portal/invoices/${invoice.id}`
        );
      }
    }

    return { success: true };
  } catch (err: unknown) {
    console.warn("Could not record failed payment attempt:", err);
    return { success: false, error: "Failed to log attempt." };
  }
}
