import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createInAppNotificationServer } from "@/data-access/notification";
import { NotificationType } from "@/type/notification";
import { BillingMutationResult } from "@/data-mutate/billing";

/**
 * Authoritatively settles an invoice via ToyyibPay online gateway (Webhook or Return URL).
 * Uses admin client to bypass RLS for server-side IPN callbacks.
 */
export async function settleToyyibPayPayment(params: {
  invoiceId: string;
  transactionRef: string;
  amountPaid: number;
  paymentMethod?: "ONLINE_BANKING" | "CARD";
}): Promise<BillingMutationResult<{ alreadyPaid: boolean }>> {
  try {
    const admin = createAdminClient();

    // 1. Fetch invoice
    const { data: invoice, error: invError } = await admin
      .from("invoice")
      .select("id, client_id, invoice_number, total_amount, invoice_status")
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

    // Resolve client id and practitioner id
    const targetClientId =
      invoice.client_id ||
      (lineItems?.[0] as unknown as { appointment?: { client_id?: string } })
        ?.appointment?.client_id;

    const targetPractitionerId = (
      lineItems?.[0] as unknown as { appointment?: { practitioner_id?: string } }
    )?.appointment?.practitioner_id;

    // Helper to send server notification with fallback for external webhooks without user cookies
    const sendNotification = async (
      userId: string,
      title: string,
      message: string,
      link: string
    ) => {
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
        // Fallback for background webhook IPN calls
      }

      try {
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
      } catch (adminNotifErr) {
        console.warn("Could not dispatch webhook payment notification:", adminNotifErr);
      }
    };

    // 5. Send notification to client
    if (targetClientId) {
      await sendNotification(
        targetClientId,
        "Online Payment Successful",
        `Your payment of MYR ${params.amountPaid.toFixed(2)} for Invoice #${invoice.invoice_number} has been confirmed.`,
        `/portal/invoices/${invoice.id}`
      );
    }

    // 6. Send notification to practitioner
    if (targetPractitionerId) {
      await sendNotification(
        targetPractitionerId,
        `Invoice #${invoice.invoice_number} Paid Online`,
        `Client has settled invoice #${invoice.invoice_number} for MYR ${params.amountPaid.toFixed(2)} via ToyyibPay online payment.`,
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
 * Records a failed/aborted payment attempt from gateway callback
 */
export async function recordFailedPaymentAttempt(params: {
  invoiceId: string;
  transactionRef: string;
  amountAttempted: number;
}): Promise<BillingMutationResult> {
  try {
    const admin = createAdminClient();

    await admin.from("payment").insert({
      invoice_id: params.invoiceId,
      amount_paid: params.amountAttempted,
      payment_method: "ONLINE_BANKING",
      transaction_reference: params.transactionRef,
      payment_status: "FAILED",
    });

    return { success: true };
  } catch (err: unknown) {
    console.warn("Could not record failed payment attempt:", err);
    return { success: false, error: "Failed to log attempt." };
  }
}
