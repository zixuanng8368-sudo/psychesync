import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import {
  ClinicFinancialMetrics,
  InvoiceItem,
  InvoiceRecord,
  PaymentRecord,
  UnbilledAppointmentItem,
} from "@/type/billing";

interface RawInvoiceItem {
  id: string;
  invoice_id: string;
  appointment_id: string | null;
  description: string;
  quantity: number | string;
  unit_price: number | string;
  line_total: number | string;
  created_at: string;
  updated_at: string;
  appointment?: {
    id: string;
    practitioner_id?: string | null;
    appointment_date: string;
    start_time: string;
    end_time: string;
    service?: {
      service_name: string;
    } | null;
  } | null;
}

interface RawPayment {
  id: string;
  invoice_id: string;
  amount_paid: number | string;
  payment_method: string;
  transaction_reference: string;
  payment_status: string;
  created_at: string;
  updated_at: string;
}

interface RawInvoice {
  id: string;
  invoice_number: number | string;
  invoice_date: string;
  subtotal: number | string;
  discount_amount: number | string;
  total_amount: number | string;
  invoice_status: string;
  client_id?: string | null;
  created_at: string;
  updated_at: string;
  client?: {
    id: string;
    first_name: string;
    middle_name?: string | null;
    last_name: string;
    email?: string | null;
    phone_number?: string | null;
    image?: string | null;
  } | null;
  items?: RawInvoiceItem[] | null;
  payments?: RawPayment[] | null;
}

function mapRawInvoice(raw: RawInvoice): InvoiceRecord {
  const items: InvoiceItem[] = (raw.items || []).map((item) => ({
    id: item.id,
    invoice_id: item.invoice_id,
    appointment_id: item.appointment_id,
    description: item.description,
    quantity: Number(item.quantity) || 1,
    unit_price: Number(item.unit_price) || 0,
    line_total: Number(item.line_total) || 0,
    created_at: item.created_at,
    updated_at: item.updated_at,
    appointment: item.appointment
      ? {
          id: item.appointment.id,
          practitioner_id: item.appointment.practitioner_id ?? null,
          appointment_date: item.appointment.appointment_date,
          start_time: item.appointment.start_time,
          end_time: item.appointment.end_time,
          service_name: item.appointment.service?.service_name,
        }
      : null,
  }));

  const payments: PaymentRecord[] = (raw.payments || []).map((pay) => ({
    id: pay.id,
    invoice_id: pay.invoice_id,
    amount_paid: Number(pay.amount_paid) || 0,
    payment_method: pay.payment_method as PaymentRecord["payment_method"],
    transaction_reference: pay.transaction_reference,
    payment_status: pay.payment_status as PaymentRecord["payment_status"],
    created_at: pay.created_at,
    updated_at: pay.updated_at,
  }));

  // Resolve client either from direct relation or from linked appointment item
  const clientFromItem = (raw.items as unknown as Array<{
    appointment?: {
      client?: {
        id: string;
        first_name: string;
        middle_name?: string | null;
        last_name: string;
        email?: string | null;
        phone_number?: string | null;
        image?: string | null;
      } | null;
    } | null;
  }>)?.find((i) => i.appointment?.client)?.appointment?.client;

  const client = raw.client || clientFromItem || null;
  const clientId = raw.client_id || client?.id || null;

  return {
    id: raw.id,
    invoice_number: Number(raw.invoice_number),
    invoice_date: raw.invoice_date,
    subtotal: Number(raw.subtotal) || 0,
    discount_amount: Number(raw.discount_amount) || 0,
    total_amount: Number(raw.total_amount) || 0,
    invoice_status: raw.invoice_status as InvoiceRecord["invoice_status"],
    client_id: clientId,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
    client,
    items,
    payments,
  };
}

let hasInvoiceClientIdCol: boolean | null = null;
async function checkInvoiceClientIdColumn(
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<boolean> {
  if (hasInvoiceClientIdCol !== null) return hasInvoiceClientIdCol;
  const { error } = await supabase.from("invoice").select("client_id").limit(1);
  hasInvoiceClientIdCol = !error;
  return hasInvoiceClientIdCol;
}

/**
 * Fetch all unbilled appointments for a given client (eligible for invoicing)
 */
export const getClientUnbilledAppointments = cache(
  async (clientId: string): Promise<UnbilledAppointmentItem[]> => {
    await requireRole(["PRACTITIONER", "ADMIN"]);
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("appointment")
      .select(
        `
        id,
        appointment_date,
        start_time,
        end_time,
        appointment_status,
        billing_status,
        service:service!appointment_service_id_fkey (
          id,
          service_name,
          price,
          duration
        ),
        service_mode:service_mode!appointment_service_mode_id_fkey (
          service_method
        ),
        practitioner:user_profile!appointment_practitioner_id_fkey (
          id,
          first_name,
          middle_name,
          last_name
        )
      `
      )
      .eq("client_id", clientId)
      .eq("billing_status", "UNBILLED")
      .order("appointment_date", { ascending: false });

    if (error || !data) {
      console.error("Failed to load unbilled appointments:", error);
      return [];
    }

    return data as unknown as UnbilledAppointmentItem[];
  }
);

/**
 * Fetch a single invoice by its ID with all items, linked appointments, and payments
 */
export const getInvoiceById = cache(
  async (invoiceId: string): Promise<InvoiceRecord | null> => {
    // Both clients, practitioners and admins can query (RLS checked)
    const supabase = await createClient();
    const hasClientId = await checkInvoiceClientIdColumn(supabase);

    const selectQuery = hasClientId
      ? `
        id,
        invoice_number,
        invoice_date,
        subtotal,
        discount_amount,
        total_amount,
        invoice_status,
        client_id,
        created_at,
        updated_at,
        client:user_profile!invoice_client_id_fkey (
          id,
          first_name,
          middle_name,
          last_name,
          email,
          phone_number,
          image
        ),
        items:invoice_item!invoice_item_invoice_id_fkey (
          id,
          invoice_id,
          appointment_id,
          description,
          quantity,
          unit_price,
          line_total,
          created_at,
          updated_at,
          appointment:appointment!invoice_item_appointment_id_fkey (
            id,
            practitioner_id,
            client_id,
            appointment_date,
            start_time,
            end_time,
            client:user_profile!appointment_client_id_fkey (
              id,
              first_name,
              middle_name,
              last_name,
              email,
              phone_number,
              image
            ),
            service:service!appointment_service_id_fkey (
              service_name
            )
          )
        ),
        payments:payment!payment_invoice_id_fkey (
          id,
          invoice_id,
          amount_paid,
          payment_method,
          transaction_reference,
          payment_status,
          created_at,
          updated_at
        )
      `
      : `
        id,
        invoice_number,
        invoice_date,
        subtotal,
        discount_amount,
        total_amount,
        invoice_status,
        created_at,
        updated_at,
        items:invoice_item!invoice_item_invoice_id_fkey (
          id,
          invoice_id,
          appointment_id,
          description,
          quantity,
          unit_price,
          line_total,
          created_at,
          updated_at,
          appointment:appointment!invoice_item_appointment_id_fkey (
            id,
            practitioner_id,
            client_id,
            appointment_date,
            start_time,
            end_time,
            client:user_profile!appointment_client_id_fkey (
              id,
              first_name,
              middle_name,
              last_name,
              email,
              phone_number,
              image
            ),
            service:service!appointment_service_id_fkey (
              service_name
            )
          )
        ),
        payments:payment!payment_invoice_id_fkey (
          id,
          invoice_id,
          amount_paid,
          payment_method,
          transaction_reference,
          payment_status,
          created_at,
          updated_at
        )
      `;

    const { data, error } = await supabase
      .from("invoice")
      .select(selectQuery)
      .eq("id", invoiceId)
      .maybeSingle();

    if (error || !data) {
      console.error(`Invoice lookup failed for ${invoiceId}:`, error);
      return null;
    }

    const raw = data as unknown as RawInvoice;
    return mapRawInvoice(raw);
  }
);

/**
 * Fetch all invoices belonging to a specific client
 */
export const getClientInvoices = cache(
  async (clientId: string): Promise<InvoiceRecord[]> => {
    const supabase = await createClient();
    const hasClientId = await checkInvoiceClientIdColumn(supabase);

    if (hasClientId) {
      const { data, error } = await supabase
        .from("invoice")
        .select(
          `
          id,
          invoice_number,
          invoice_date,
          subtotal,
          discount_amount,
          total_amount,
          invoice_status,
          client_id,
          created_at,
          updated_at,
          client:user_profile!invoice_client_id_fkey (
            id,
            first_name,
            middle_name,
            last_name,
            email,
            phone_number,
            image
          ),
          items:invoice_item!invoice_item_invoice_id_fkey (
            id,
            invoice_id,
            appointment_id,
            description,
            quantity,
            unit_price,
            line_total,
            created_at,
            updated_at,
            appointment:appointment!invoice_item_appointment_id_fkey (
              id,
              practitioner_id,
              client_id,
              appointment_date,
              start_time,
              end_time,
              service:service!appointment_service_id_fkey (
                service_name
              )
            )
          ),
          payments:payment!payment_invoice_id_fkey (
            id,
            invoice_id,
            amount_paid,
            payment_method,
            transaction_reference,
            payment_status,
            created_at,
            updated_at
          )
        `
        )
        .eq("client_id", clientId)
        .order("invoice_date", { ascending: false });

      if (!error && data) {
        return (data as unknown as RawInvoice[]).map(mapRawInvoice);
      }
    }

    // Fallback: lookup via appointment -> invoice_item linkage
    const { data: appts } = await supabase
      .from("appointment")
      .select("id")
      .eq("client_id", clientId);

    const apptIds = (appts || []).map((a) => a.id);
    if (apptIds.length === 0) return [];

    const { data: invoiceItems } = await supabase
      .from("invoice_item")
      .select("invoice_id")
      .in("appointment_id", apptIds);

    const invoiceIds = Array.from(
      new Set((invoiceItems || []).map((i) => i.invoice_id))
    );
    if (invoiceIds.length === 0) return [];

    const { data: fallbackInvoices } = await supabase
      .from("invoice")
      .select(
        `
        id,
        invoice_number,
        invoice_date,
        subtotal,
        discount_amount,
        total_amount,
        invoice_status,
        created_at,
        updated_at,
        items:invoice_item!invoice_item_invoice_id_fkey (
          id,
          invoice_id,
          appointment_id,
          description,
          quantity,
          unit_price,
          line_total,
          created_at,
          updated_at,
          appointment:appointment!invoice_item_appointment_id_fkey (
            id,
            practitioner_id,
            client_id,
            appointment_date,
            start_time,
            end_time,
            client:user_profile!appointment_client_id_fkey (
              id,
              first_name,
              middle_name,
              last_name,
              email,
              phone_number,
              image
            ),
            service:service!appointment_service_id_fkey (
              service_name
            )
          )
        ),
        payments:payment!payment_invoice_id_fkey (
          id,
          invoice_id,
          amount_paid,
          payment_method,
          transaction_reference,
          payment_status,
          created_at,
          updated_at
        )
      `
      )
      .in("id", invoiceIds)
      .order("invoice_date", { ascending: false });

    return (fallbackInvoices || []).map((raw) =>
      mapRawInvoice(raw as unknown as RawInvoice)
    );
  }
);

/**
 * Fetch all invoices for staff / admin overview hubs
 */
export const getAllClinicInvoices = cache(
  async (filters?: {
    status?: string;
    search?: string;
    practitionerId?: string;
  }): Promise<InvoiceRecord[]> => {
    await requireRole(["PRACTITIONER", "ADMIN"]);
    const supabase = await createClient();
    const hasClientId = await checkInvoiceClientIdColumn(supabase);

    const selectQuery = hasClientId
      ? `
        id,
        invoice_number,
        invoice_date,
        subtotal,
        discount_amount,
        total_amount,
        invoice_status,
        client_id,
        created_at,
        updated_at,
        client:user_profile!invoice_client_id_fkey (
          id,
          first_name,
          middle_name,
          last_name,
          email,
          phone_number,
          image
        ),
        items:invoice_item!invoice_item_invoice_id_fkey (
          id,
          invoice_id,
          appointment_id,
          description,
          quantity,
          unit_price,
          line_total,
          created_at,
          updated_at,
          appointment:appointment!invoice_item_appointment_id_fkey (
            id,
            practitioner_id,
            appointment_date,
            start_time,
            end_time,
            client:user_profile!appointment_client_id_fkey (
              id,
              first_name,
              middle_name,
              last_name,
              email,
              phone_number,
              image
            ),
            service:service!appointment_service_id_fkey (
              service_name
            )
          )
        ),
        payments:payment!payment_invoice_id_fkey (
          id,
          invoice_id,
          amount_paid,
          payment_method,
          transaction_reference,
          payment_status,
          created_at,
          updated_at
        )
      `
      : `
        id,
        invoice_number,
        invoice_date,
        subtotal,
        discount_amount,
        total_amount,
        invoice_status,
        created_at,
        updated_at,
        items:invoice_item!invoice_item_invoice_id_fkey (
          id,
          invoice_id,
          appointment_id,
          description,
          quantity,
          unit_price,
          line_total,
          created_at,
          updated_at,
          appointment:appointment!invoice_item_appointment_id_fkey (
            id,
            practitioner_id,
            appointment_date,
            start_time,
            end_time,
            client:user_profile!appointment_client_id_fkey (
              id,
              first_name,
              middle_name,
              last_name,
              email,
              phone_number,
              image
            ),
            service:service!appointment_service_id_fkey (
              service_name
            )
          )
        ),
        payments:payment!payment_invoice_id_fkey (
          id,
          invoice_id,
          amount_paid,
          payment_method,
          transaction_reference,
          payment_status,
          created_at,
          updated_at
        )
      `;

    let query = supabase
      .from("invoice")
      .select(selectQuery)
      .order("invoice_date", { ascending: false });

    if (filters?.status && filters.status !== "ALL") {
      query = query.eq("invoice_status", filters.status);
    }

    const { data, error } = await query;
    if (error || !data) {
      console.error("Failed to load clinic invoices:", error);
      return [];
    }

    let invoices = (data as unknown as RawInvoice[]).map(mapRawInvoice);

    // If practitionerId filter applies (for practitioner-only view), restrict to invoices with their appointments or clients
    if (filters?.practitionerId) {
      const [caseClientsRes, apptClientsRes] = await Promise.all([
        supabase
          .from("case")
          .select("client_id")
          .eq("practitioner_id", filters.practitionerId),
        supabase
          .from("appointment")
          .select("client_id")
          .eq("practitioner_id", filters.practitionerId),
      ]);

      const clientIds = new Set<string>();
      caseClientsRes.data?.forEach((c) => c.client_id && clientIds.add(c.client_id));
      apptClientsRes.data?.forEach((a) => a.client_id && clientIds.add(a.client_id));

      invoices = invoices.filter(
        (inv) =>
          inv.items.some(
            (item) => item.appointment?.practitioner_id === filters.practitionerId
          ) ||
          (inv.client_id && clientIds.has(inv.client_id))
      );
    }

    // Client-side search matching invoice number or client name
    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      invoices = invoices.filter((inv) => {
        const numMatch = inv.invoice_number.toString().includes(q);
        const formattedNumMatch = `inv-${inv.invoice_number}`.includes(q);
        const nameMatch = inv.client
          ? `${inv.client.first_name} ${inv.client.last_name}`
              .toLowerCase()
              .includes(q)
          : false;
        const emailMatch = inv.client?.email?.toLowerCase().includes(q) ?? false;
        return numMatch || formattedNumMatch || nameMatch || emailMatch;
      });
    }

    return invoices;
  }
);

/**
 * Calculates high-level financial metrics for admin dashboards and reports
 */
export const getClinicFinancialMetrics = cache(
  async (practitionerId?: string): Promise<ClinicFinancialMetrics> => {
    await requireRole(["PRACTITIONER", "ADMIN"]);
    const supabase = await createClient();

    let unbilledQuery = supabase
      .from("appointment")
      .select("id", { count: "exact", head: true })
      .eq("billing_status", "UNBILLED");

    if (practitionerId) {
      unbilledQuery = unbilledQuery.eq("practitioner_id", practitionerId);
    }

    const [{ data: invoices }, { data: payments }, { count: unbilledCount }] =
      await Promise.all([
        supabase
          .from("invoice")
          .select("id, total_amount, invoice_status, client_id, items:invoice_item(appointment:appointment(practitioner_id))"),
        supabase
          .from("payment")
          .select("amount_paid, payment_method, payment_status, invoice:invoice(client_id, items:invoice_item(appointment:appointment(practitioner_id)))")
          .eq("payment_status", "COMPLETED"),
        unbilledQuery,
      ]);

    let filteredInvoices = invoices || [];
    let filteredPayments = payments || [];

    if (practitionerId) {
      const [caseClientsRes, apptClientsRes] = await Promise.all([
        supabase.from("case").select("client_id").eq("practitioner_id", practitionerId),
        supabase.from("appointment").select("client_id").eq("practitioner_id", practitionerId),
      ]);

      const clientIds = new Set<string>();
      caseClientsRes.data?.forEach((c) => c.client_id && clientIds.add(c.client_id));
      apptClientsRes.data?.forEach((a) => a.client_id && clientIds.add(a.client_id));

      filteredInvoices = filteredInvoices.filter((inv) => {
        const hasPractitionerAppt =
          Array.isArray(inv.items) &&
          inv.items.some((it) => {
            const appt = Array.isArray(it.appointment)
              ? it.appointment[0]
              : it.appointment;
            return appt?.practitioner_id === practitionerId;
          });
        const isPractitionerClient = inv.client_id && clientIds.has(inv.client_id);
        return hasPractitionerAppt || isPractitionerClient;
      });

      filteredPayments = filteredPayments.filter((p) => {
        const inv = (
          p as unknown as {
            invoice?: {
              items?: Array<{ appointment?: { practitioner_id?: string | null } | null }>;
              client_id?: string | null;
            } | null;
          }
        ).invoice;
        if (!inv) return false;
        const hasPractitionerAppt =
          Array.isArray(inv.items) &&
          inv.items.some(
            (it) => it.appointment?.practitioner_id === practitionerId
          );
        const isPractitionerClient = inv.client_id && clientIds.has(inv.client_id);
        return hasPractitionerAppt || isPractitionerClient;
      });
    }

    const totalInvoicesIssued = filteredInvoices.length;
    const totalPaidInvoices = filteredInvoices.filter(
      (i) => i.invoice_status === "PAID"
    ).length;

    const totalRevenueCollected = filteredPayments.reduce(
      (acc, p) => acc + (Number(p.amount_paid) || 0),
      0
    );

    const totalPendingReceivables = filteredInvoices
      .filter((i) => i.invoice_status === "ISSUED")
      .reduce((acc, i) => acc + (Number(i.total_amount) || 0), 0);

    const paymentMethodBreakdown = {
      onlineBanking: 0,
      card: 0,
      cash: 0,
    };

    for (const p of filteredPayments) {
      const amt = Number(p.amount_paid) || 0;
      if (p.payment_method === "ONLINE_BANKING") {
        paymentMethodBreakdown.onlineBanking += amt;
      } else if (p.payment_method === "CARD") {
        paymentMethodBreakdown.card += amt;
      } else if (p.payment_method === "CASH") {
        paymentMethodBreakdown.cash += amt;
      }
    }

    return {
      totalRevenueCollected,
      totalPendingReceivables,
      totalInvoicesIssued,
      totalPaidInvoices,
      totalUnbilledAppointments: unbilledCount || 0,
      paymentMethodBreakdown,
    };
  }
);
