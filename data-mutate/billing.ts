import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth";
import {
  CreateInvoiceInput,
  createInvoiceSchema,
  RecordOfflinePaymentInput,
  recordOfflinePaymentSchema,
} from "@/type/billing";

export type BillingMutationResult<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string | null;
};

/**
 * Creates an invoice with multi-appointment linkage and optional custom items.
 * Transitions linked appointments: UNBILLED -> INVOICED.
 */
export async function createInvoice(
  rawInput: CreateInvoiceInput
): Promise<BillingMutationResult<{ id: string; invoiceNumber: number }>> {
  try {
    await requireRole(["PRACTITIONER", "ADMIN"]);
    const validated = createInvoiceSchema.parse(rawInput);
    const supabase = await createClient();

    let subtotal = 0;
    const itemsToInsert: Array<{
      appointment_id: string | null;
      description: string;
      quantity: number;
      unit_price: number;
      line_total: number;
    }> = [];

    // 1. Process selected appointments
    if (validated.appointmentIds.length > 0) {
      const { data: appointments, error: apptError } = await supabase
        .from("appointment")
        .select(
          `
          id,
          client_id,
          billing_status,
          appointment_date,
          service:service!appointment_service_id_fkey (
            service_name,
            price
          )
        `
        )
        .in("id", validated.appointmentIds);

      if (apptError || !appointments) {
        return {
          success: false,
          error: "Failed to retrieve selected appointments.",
        };
      }

      // Verify appointments belong to the target client and are UNBILLED
      for (const appt of appointments) {
        if (appt.client_id !== validated.clientId) {
          return {
            success: false,
            error: "One or more appointments do not belong to the selected client.",
          };
        }
        if (appt.billing_status !== "UNBILLED") {
          return {
            success: false,
            error: `Appointment on ${appt.appointment_date} is already invoiced or billed.`,
          };
        }

        const rawService = Array.isArray(appt.service)
          ? appt.service[0]
          : appt.service;
        const unitPrice = Number(rawService?.price) || 0;
        const lineTotal = unitPrice;
        subtotal += lineTotal;

        itemsToInsert.push({
          appointment_id: appt.id,
          description: `${rawService?.service_name ?? "Clinical Consultation"} (${appt.appointment_date})`,
          quantity: 1,
          unit_price: unitPrice,
          line_total: lineTotal,
        });
      }
    }

    // 2. Process custom ad-hoc line items
    for (const custom of validated.customItems) {
      const lineTotal = Number((custom.quantity * custom.unit_price).toFixed(2));
      subtotal += lineTotal;

      itemsToInsert.push({
        appointment_id: null,
        description: custom.description,
        quantity: custom.quantity,
        unit_price: custom.unit_price,
        line_total: lineTotal,
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    const discountAmount = Number(
      ((subtotal * validated.discountPercentage) / 100).toFixed(2)
    );
    const totalAmount = Number((subtotal - discountAmount).toFixed(2));
    const invoiceDate =
      validated.invoiceDate || new Date().toISOString().slice(0, 10);

    // 3. Insert invoice record (with graceful fallback if client_id column hasn't been migrated yet)
    const invoicePayload: Record<string, unknown> = {
      client_id: validated.clientId,
      invoice_date: invoiceDate,
      subtotal,
      discount_amount: discountAmount,
      total_amount: totalAmount,
      invoice_status: "ISSUED",
    };

    let { data: insertedInvoice, error: invError } = await supabase
      .from("invoice")
      .insert(invoicePayload)
      .select("id, invoice_number")
      .single();

    if (
      invError &&
      (invError.code === "PGRST204" ||
        invError.code === "42703" ||
        invError.message?.includes("client_id"))
    ) {
      delete invoicePayload.client_id;
      const retry = await supabase
        .from("invoice")
        .insert(invoicePayload)
        .select("id, invoice_number")
        .single();
      insertedInvoice = retry.data;
      invError = retry.error;
    }

    if (invError || !insertedInvoice) {
      console.error("Failed to insert invoice:", invError);
      return { success: false, error: invError?.message || "Failed to issue invoice." };
    }

    // 4. Insert line items
    const lineItemsPayload = itemsToInsert.map((item) => ({
      invoice_id: insertedInvoice.id,
      ...item,
    }));

    const { error: itemsError } = await supabase
      .from("invoice_item")
      .insert(lineItemsPayload);

    if (itemsError) {
      console.error("Failed to insert line items:", itemsError);
      // Clean up invoice to preserve transaction consistency
      await supabase.from("invoice").delete().eq("id", insertedInvoice.id);
      return { success: false, error: "Failed to save invoice line items." };
    }

    // 5. Update appointments: UNBILLED -> INVOICED
    if (validated.appointmentIds.length > 0) {
      await supabase
        .from("appointment")
        .update({ billing_status: "INVOICED" })
        .in("id", validated.appointmentIds);
    }

    // 6. Dispatch real-time in-app notification to client
    try {
      await supabase.from("notification").insert({
        user_id: validated.clientId,
        title: "New Clinical Invoice Issued",
        message: `Invoice #${insertedInvoice.invoice_number} has been issued for MYR ${totalAmount.toFixed(2)}.`,
        notification_type: "BILLING",
        link: `/portal/invoices/${insertedInvoice.id}`,
        is_read: false,
        created_at: new Date().toISOString(),
      });
    } catch (notifErr) {
      console.warn("Could not dispatch invoice notification:", notifErr);
    }

    return {
      success: true,
      data: {
        id: insertedInvoice.id,
        invoiceNumber: insertedInvoice.invoice_number,
      },
    };
  } catch (err: unknown) {
    console.error("Error creating invoice:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create invoice.",
    };
  }
}

/**
 * Records an offline settlement (Cash, Card terminal, Bank transfer) at clinic front desk.
 * Transitions invoice: ISSUED -> PAID, and linked appointments: INVOICED -> BILLED.
 */
export async function recordOfflinePayment(
  rawInput: RecordOfflinePaymentInput
): Promise<BillingMutationResult> {
  try {
    await requireRole(["PRACTITIONER", "ADMIN"]);
    const validated = recordOfflinePaymentSchema.parse(rawInput);
    const supabase = await createClient();

    // 1. Fetch invoice to verify status and amount
    const { data: invoice, error: invError } = await supabase
      .from("invoice")
      .select("id, client_id, invoice_number, total_amount, invoice_status")
      .eq("id", validated.invoiceId)
      .single();

    if (invError || !invoice) {
      return { success: false, error: "Invoice not found." };
    }

    if (invoice.invoice_status === "PAID") {
      return { success: false, error: "Invoice is already marked as PAID." };
    }

    if (invoice.invoice_status === "VOID") {
      return { success: false, error: "Cannot record payment on a VOID invoice." };
    }

    // 2. Insert payment record
    const { error: payError } = await supabase.from("payment").insert({
      invoice_id: invoice.id,
      amount_paid: validated.amountPaid,
      payment_method: validated.paymentMethod,
      transaction_reference: validated.transactionReference,
      payment_status: "COMPLETED",
    });

    if (payError) {
      console.error("Failed to insert payment record:", payError);
      return { success: false, error: "Failed to record payment in ledger." };
    }

    // 3. Mark invoice as PAID
    await supabase
      .from("invoice")
      .update({
        invoice_status: "PAID",
        updated_at: new Date().toISOString(),
      })
      .eq("id", invoice.id);

    // 4. Mark attached appointments as BILLED
    const { data: lineItems } = await supabase
      .from("invoice_item")
      .select("appointment_id")
      .eq("invoice_id", invoice.id);

    const apptIds = (lineItems || [])
      .map((i) => i.appointment_id)
      .filter((id): id is string => Boolean(id));

    if (apptIds.length > 0) {
      await supabase
        .from("appointment")
        .update({ billing_status: "BILLED" })
        .in("id", apptIds);
    }

    // 5. Send notification to client
    if (invoice.client_id) {
      try {
        await supabase.from("notification").insert({
          user_id: invoice.client_id,
          title: "Payment Received",
          message: `Payment of MYR ${validated.amountPaid.toFixed(2)} for Invoice #${invoice.invoice_number} has been confirmed.`,
          notification_type: "BILLING",
          link: `/portal/invoices/${invoice.id}`,
          is_read: false,
          created_at: new Date().toISOString(),
        });
      } catch (notifErr) {
        console.warn("Could not dispatch payment confirmation notification:", notifErr);
      }
    }

    return { success: true };
  } catch (err: unknown) {
    console.error("Error recording offline payment:", err);
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to record offline payment.",
    };
  }
}

/**
 * Voids an unpaid invoice.
 * Reverts attached appointments: INVOICED -> UNBILLED.
 */
export async function voidInvoice(invoiceId: string): Promise<BillingMutationResult> {
  try {
    await requireRole(["PRACTITIONER", "ADMIN"]);
    const supabase = await createClient();

    const { data: invoice, error: invError } = await supabase
      .from("invoice")
      .select("id, invoice_status")
      .eq("id", invoiceId)
      .single();

    if (invError || !invoice) {
      return { success: false, error: "Invoice not found." };
    }

    if (invoice.invoice_status === "PAID") {
      return { success: false, error: "Settled invoices cannot be voided." };
    }

    if (invoice.invoice_status === "VOID") {
      return { success: true };
    }

    // 1. Update invoice status to VOID
    await supabase
      .from("invoice")
      .update({
        invoice_status: "VOID",
        updated_at: new Date().toISOString(),
      })
      .eq("id", invoiceId);

    // 2. Release linked appointments back to UNBILLED
    const { data: lineItems } = await supabase
      .from("invoice_item")
      .select("appointment_id")
      .eq("invoice_id", invoiceId);

    const apptIds = (lineItems || [])
      .map((i) => i.appointment_id)
      .filter((id): id is string => Boolean(id));

    if (apptIds.length > 0) {
      await supabase
        .from("appointment")
        .update({ billing_status: "UNBILLED" })
        .in("id", apptIds);
    }

    return { success: true };
  } catch (err: unknown) {
    console.error("Error voiding invoice:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to void invoice.",
    };
  }
}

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
      .select("appointment_id")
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

    // 5. Send notification to client
    if (invoice.client_id) {
      try {
        await admin.from("notification").insert({
          user_id: invoice.client_id,
          title: "Online Payment Successful",
          message: `Your payment of MYR ${params.amountPaid.toFixed(2)} for Invoice #${invoice.invoice_number} has been confirmed.`,
          notification_type: "BILLING",
          link: `/portal/invoices/${invoice.id}`,
          is_read: false,
          created_at: new Date().toISOString(),
        });
      } catch (notifErr) {
        console.warn("Could not dispatch payment confirmation notification:", notifErr);
      }
    }

    return { success: true, data: { alreadyPaid: false } };
  } catch (err: unknown) {
    console.error("Exception in settleToyyibPayPayment:", err);
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to settle ToyyibPay payment.",
    };
  }
}

/**
 * Logs a failed or cancelled payment attempt in the payment table for audit trails.
 */
export async function recordFailedPaymentAttempt(params: {
  invoiceId: string;
  transactionRef: string;
  amount: number;
}): Promise<BillingMutationResult> {
  try {
    const admin = createAdminClient();
    await admin.from("payment").insert({
      invoice_id: params.invoiceId,
      amount_paid: params.amount,
      payment_method: "ONLINE_BANKING",
      transaction_reference: params.transactionRef,
      payment_status: "FAILED",
    });

    return { success: true };
  } catch (err) {
    console.error("Error logging failed payment attempt:", err);
    return { success: false, error: "Failed to log attempt." };
  }
}
