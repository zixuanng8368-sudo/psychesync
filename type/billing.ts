import { z } from "zod";

export type InvoiceStatus = "DRAFT" | "ISSUED" | "PAID" | "VOID";
export type PaymentStatus = "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED";
export type PaymentMethod = "CASH" | "ONLINE_BANKING" | "CARD" | "E_WALLET";
export type BillingStatus = "BILLED" | "UNBILLED" | "INVOICED";

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  appointment_id: string | null;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  created_at: string;
  updated_at: string;
  appointment?: {
    id: string;
    practitioner_id?: string | null;
    appointment_date: string;
    start_time: string;
    end_time: string;
    service_name?: string;
  } | null;
}

export interface PaymentRecord {
  id: string;
  invoice_id: string;
  amount_paid: number;
  payment_method: PaymentMethod;
  transaction_reference: string;
  payment_status: PaymentStatus;
  created_at: string;
  updated_at: string;
}

export interface InvoiceClientSummary {
  id: string;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  email?: string | null;
  phone_number?: string | null;
  image?: string | null;
}

export interface InvoiceRecord {
  id: string;
  invoice_number: number;
  invoice_date: string;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  invoice_status: InvoiceStatus;
  client_id?: string | null;
  created_at: string;
  updated_at: string;
  client?: InvoiceClientSummary | null;
  items: InvoiceItem[];
  payments: PaymentRecord[];
}

export interface UnbilledAppointmentItem {
  id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  appointment_status: string;
  billing_status: BillingStatus;
  service?: {
    id: string;
    service_name: string;
    price: number;
    duration: number;
  } | null;
  service_mode?: {
    service_method: string;
  } | null;
  practitioner?: {
    id: string;
    first_name: string;
    middle_name?: string | null;
    last_name: string;
  } | null;
}

export interface ClinicFinancialMetrics {
  totalRevenueCollected: number;
  totalPendingReceivables: number;
  totalInvoicesIssued: number;
  totalPaidInvoices: number;
  totalUnbilledAppointments: number;
  paymentMethodBreakdown: {
    onlineBanking: number;
    card: number;
    cash: number;
  };
}

/**
 * Format invoice numbers into standard PsycheSync clinical accounting format:
 * e.g., INV-2026-00001
 */
export function formatInvoiceNumber(
  invoiceNumber: number,
  invoiceDate?: string | Date | null
): string {
  const year = invoiceDate
    ? new Date(invoiceDate).getFullYear()
    : new Date().getFullYear();
  const padded = Math.max(0, invoiceNumber).toString().padStart(5, "0");
  return `INV-${year}-${padded}`;
}

// ==============================================================================
// ZOD VALIDATION SCHEMAS
// ==============================================================================

export const customLineItemSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(250, "Description must be under 250 characters"),
  quantity: z
    .number()
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .default(1),
  unit_price: z
    .number()
    .min(0, "Unit price cannot be negative"),
});

export type CustomLineItemInput = z.infer<typeof customLineItemSchema>;

export const createInvoiceSchema = z.object({
  clientId: z.string().uuid("Invalid client ID"),
  appointmentIds: z.array(z.string().uuid("Invalid appointment ID")).default([]),
  customItems: z.array(customLineItemSchema).default([]),
  discountPercentage: z
    .number()
    .min(0, "Discount percentage cannot be negative")
    .max(100, "Discount percentage cannot exceed 100%")
    .default(0),
  invoiceDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (expected YYYY-MM-DD)")
    .optional(),
}).refine(
  (data) => data.appointmentIds.length > 0 || data.customItems.length > 0,
  {
    message: "At least one appointment or custom item must be included in the invoice",
    path: ["appointmentIds"],
  }
);

export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;

export const recordOfflinePaymentSchema = z.object({
  invoiceId: z.string().uuid("Invalid invoice ID"),
  paymentMethod: z.enum(["CASH", "ONLINE_BANKING", "CARD", "E_WALLET"], {
    message: "Invalid payment method",
  }),
  amountPaid: z.number().positive("Amount paid must be greater than zero"),
  transactionReference: z
    .string()
    .trim()
    .min(1, "Reference number / receipt note is required")
    .max(100, "Reference must be under 100 characters"),
});

export type RecordOfflinePaymentInput = z.infer<typeof recordOfflinePaymentSchema>;

export const toyyibPayBillInputSchema = z.object({
  invoiceId: z.string().uuid("Invalid invoice ID"),
});

export type ToyyibPayBillInput = z.infer<typeof toyyibPayBillInputSchema>;
