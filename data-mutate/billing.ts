"use client";

import { createClient } from "@/lib/supabase/client";
import { createInAppNotification } from "./notification";
import { NotificationType } from "@/type/notification";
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
 * Dispatches notifications without server route handlers or admin privileges.
 */
export async function createInvoice(
  rawInput: CreateInvoiceInput
): Promise<BillingMutationResult<{ id: string; invoiceNumber: number }>> {
  try {
    const validated = createInvoiceSchema.parse(rawInput);
    const supabase = createClient();

    // 1. Authenticate caller and check staff role
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Authentication required to issue invoices." };
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profile")
      .select("id, role, first_name, last_name")
      .eq("user_id", user.id)
      .single();

    if (
      profileError ||
      !profile ||
      (profile.role !== "PRACTITIONER" && profile.role !== "ADMIN")
    ) {
      return {
        success: false,
        error: "Only practitioners and clinic administrators can issue invoices.",
      };
    }

    let subtotal = 0;
    const itemsToInsert: Array<{
      appointment_id: string | null;
      description: string;
      quantity: number;
      unit_price: number;
      line_total: number;
    }> = [];

    // 2. Process selected appointments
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

    // 3. Process custom items or additional services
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

    // 4. Insert invoice record (with graceful fallback if client_id column hasn't been migrated)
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

    // 5. Insert line items
    const lineItemsPayload = itemsToInsert.map((item) => ({
      invoice_id: insertedInvoice.id,
      ...item,
    }));

    const { error: itemsError } = await supabase
      .from("invoice_item")
      .insert(lineItemsPayload);

    if (itemsError) {
      console.error("Failed to insert line items:", itemsError);
      await supabase.from("invoice").delete().eq("id", insertedInvoice.id);
      return { success: false, error: "Failed to save invoice line items." };
    }

    // 6. Update appointments: UNBILLED -> INVOICED
    if (validated.appointmentIds.length > 0) {
      await supabase
        .from("appointment")
        .update({ billing_status: "INVOICED" })
        .in("id", validated.appointmentIds);
    }

    // 7. Dispatch in-app notification to client directly (without server route handler or admin bypass)
    try {
      await createInAppNotification({
        userId: validated.clientId,
        title: "New Clinical Invoice Issued",
        message: `Invoice #${insertedInvoice.invoice_number} has been issued for MYR ${totalAmount.toFixed(2)}.`,
        notificationType: NotificationType.BILLING,
        link: `/portal/invoices/${insertedInvoice.id}`,
      });
    } catch (notifErr) {
      console.warn("Could not dispatch invoice notification to client:", notifErr);
    }

    // 8. Also dispatch in-app notification confirmation to practitioner
    try {
      await createInAppNotification({
        userId: profile.id,
        title: `Invoice #${insertedInvoice.invoice_number} Issued`,
        message: `Invoice #${insertedInvoice.invoice_number} (MYR ${totalAmount.toFixed(2)}) has been issued for your client.`,
        notificationType: NotificationType.BILLING,
        link: `/dashboard/invoices`,
      });
    } catch (notifErr) {
      console.warn("Could not dispatch confirmation notification to practitioner:", notifErr);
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
    const validated = recordOfflinePaymentSchema.parse(rawInput);
    const supabase = createClient();

    // 1. Authenticate user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Authentication required." };
    }

    const { data: profile } = await supabase
      .from("user_profile")
      .select("id, role, first_name, last_name")
      .eq("user_id", user.id)
      .single();

    // 2. Fetch invoice to verify status and amount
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

    // 3. Insert payment record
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

    // 4. Mark invoice as PAID
    await supabase
      .from("invoice")
      .update({
        invoice_status: "PAID",
        updated_at: new Date().toISOString(),
      })
      .eq("id", invoice.id);

    // 5. Mark attached appointments as BILLED
    const { data: lineItems } = await supabase
      .from("invoice_item")
      .select("appointment_id, appointment:appointment(practitioner_id, client_id)")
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

    // Resolve client id
    const targetClientId =
      invoice.client_id ||
      (lineItems?.[0] as unknown as { appointment?: { client_id?: string } })
        ?.appointment?.client_id;

    // 6. Send notification to client
    if (targetClientId) {
      try {
        await createInAppNotification({
          userId: targetClientId,
          title: "Payment Confirmed",
          message: `Your payment of MYR ${validated.amountPaid.toFixed(2)} for Invoice #${invoice.invoice_number} has been recorded.`,
          notificationType: NotificationType.BILLING,
          link: `/portal/invoices/${invoice.id}`,
        });
      } catch (notifErr) {
        console.warn("Could not dispatch payment confirmation notification to client:", notifErr);
      }
    }

    // 7. Send notification to practitioner(s)
    const assignedPractitionerId = (
      lineItems?.[0] as unknown as { appointment?: { practitioner_id?: string } }
    )?.appointment?.practitioner_id;

    if (profile?.id) {
      try {
        await createInAppNotification({
          userId: profile.id,
          title: `Invoice #${invoice.invoice_number} Settled`,
          message: `Payment of MYR ${validated.amountPaid.toFixed(2)} for Invoice #${invoice.invoice_number} has been settled in full.`,
          notificationType: NotificationType.BILLING,
          link: `/dashboard/invoices`,
        });
      } catch (notifErr) {
        console.warn("Could not dispatch payment notification to practitioner:", notifErr);
      }
    }

    if (assignedPractitionerId && assignedPractitionerId !== profile?.id) {
      try {
        await createInAppNotification({
          userId: assignedPractitionerId,
          title: `Invoice #${invoice.invoice_number} Settled`,
          message: `Payment of MYR ${validated.amountPaid.toFixed(2)} for Invoice #${invoice.invoice_number} has been settled in full.`,
          notificationType: NotificationType.BILLING,
          link: `/dashboard/invoices`,
        });
      } catch (notifErr) {
        console.warn("Could not dispatch payment notification to assigned practitioner:", notifErr);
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
    const supabase = createClient();

    // 1. Authenticate user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Authentication required." };
    }

    const { data: profile } = await supabase
      .from("user_profile")
      .select("id, role")
      .eq("user_id", user.id)
      .single();

    if (
      !profile ||
      (profile.role !== "PRACTITIONER" && profile.role !== "ADMIN")
    ) {
      return {
        success: false,
        error: "Only practitioners and clinic administrators can void invoices.",
      };
    }

    const { data: invoice, error: invError } = await supabase
      .from("invoice")
      .select("id, invoice_number, client_id, invoice_status")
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

    // 2. Update invoice status to VOID
    await supabase
      .from("invoice")
      .update({
        invoice_status: "VOID",
        updated_at: new Date().toISOString(),
      })
      .eq("id", invoiceId);

    // 3. Release linked appointments back to UNBILLED
    const { data: lineItems } = await supabase
      .from("invoice_item")
      .select("appointment_id, appointment:appointment(client_id, practitioner_id)")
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

    const targetClientId =
      invoice.client_id ||
      (lineItems?.[0] as unknown as { appointment?: { client_id?: string } })
        ?.appointment?.client_id;

    // 4. Notify client of voided invoice
    if (targetClientId) {
      try {
        await createInAppNotification({
          userId: targetClientId,
          title: "Invoice Voided",
          message: `Invoice #${invoice.invoice_number} has been voided by the clinic.`,
          notificationType: NotificationType.BILLING,
          link: `/portal/invoices`,
        });
      } catch (notifErr) {
        console.warn("Could not dispatch void notification to client:", notifErr);
      }
    }

    // 5. Notify practitioner(s)
    const assignedPractitionerId = (
      lineItems?.[0] as unknown as { appointment?: { practitioner_id?: string } }
    )?.appointment?.practitioner_id;

    if (profile?.id) {
      try {
        await createInAppNotification({
          userId: profile.id,
          title: `Invoice #${invoice.invoice_number} Voided`,
          message: `Invoice #${invoice.invoice_number} has been marked as VOID. Linked appointments reverted to UNBILLED.`,
          notificationType: NotificationType.BILLING,
          link: `/dashboard/invoices`,
        });
      } catch (notifErr) {
        console.warn("Could not dispatch void notification to practitioner:", notifErr);
      }
    }

    if (assignedPractitionerId && assignedPractitionerId !== profile?.id) {
      try {
        await createInAppNotification({
          userId: assignedPractitionerId,
          title: `Invoice #${invoice.invoice_number} Voided`,
          message: `Invoice #${invoice.invoice_number} has been marked as VOID by clinic staff.`,
          notificationType: NotificationType.BILLING,
          link: `/dashboard/invoices`,
        });
      } catch (notifErr) {
        console.warn("Could not dispatch void notification to assigned practitioner:", notifErr);
      }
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
