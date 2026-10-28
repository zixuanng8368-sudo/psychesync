"use client";

import { useState } from "react";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  Download,
  Printer,
  ShieldCheck,
  Building2,
  Receipt,
  Loader2,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatInvoiceNumber, InvoiceRecord } from "@/type/billing";
import { formatDate } from "@/util/formatter";
import { toast } from "sonner";

interface InvoiceDetailViewProps {
  invoice: InvoiceRecord;
  userRole: "CLIENT" | "PRACTITIONER" | "ADMIN";
}

export function InvoiceDetailView({
  invoice,
  userRole,
}: Readonly<InvoiceDetailViewProps>) {
  const [paying, setPaying] = useState(false);

  const formattedNum = formatInvoiceNumber(
    invoice.invoice_number,
    invoice.invoice_date
  );

  const isPaid = invoice.invoice_status === "PAID";
  const isUnpaid =
    invoice.invoice_status === "ISSUED" || invoice.invoice_status === "DRAFT";

  const clientName = invoice.client
    ? [invoice.client.first_name, invoice.client.middle_name, invoice.client.last_name]
        .filter(Boolean)
        .join(" ")
    : "Walk-In Client";

  const handlePayOnline = async () => {
    setPaying(true);
    try {
      const res = await fetch("/api/payments/toyyibpay/create-bill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: invoice.id }),
      });

      const json = await res.json();
      if (!res.ok || !json.success || !json.checkoutUrl) {
        toast.error(json.error || "Unable to launch ToyyibPay checkout.");
        setPaying(false);
        return;
      }

      toast.info("Redirecting to ToyyibPay secure gateway...");
      window.location.href = json.checkoutUrl;
    } catch (err) {
      console.error("Error creating ToyyibPay bill:", err);
      toast.error("Failed to connect to gateway.");
      setPaying(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Top Action Bar (hidden when printing) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xl font-extrabold text-foreground">
            {formattedNum}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-0.5 text-xs font-semibold border ${
              isPaid
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
            }`}
          >
            {isPaid ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
            {invoice.invoice_status}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Print Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="gap-1.5 text-xs h-9"
          >
            <Printer className="h-4 w-4" />
            <span>Print</span>
          </Button>

          {/* Download Official PDF */}
          <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs h-9">
            <a href={`/api/invoices/${invoice.id}/download-pdf`} download>
              <Download className="h-4 w-4" />
              <span>Download PDF</span>
            </a>
          </Button>

          {/* Pay Online Button (if unpaid) */}
          {isUnpaid && (
            <Button
              size="sm"
              disabled={paying}
              onClick={handlePayOnline}
              className="gap-2 text-xs h-9 font-semibold"
            >
              {paying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              <span>Pay Online via ToyyibPay</span>
            </Button>
          )}
        </div>
      </div>

      {/* Main Printable Medical Invoice Canvas */}
      <div className="rounded-2xl border border-border bg-card p-8 md:p-12 shadow-sm space-y-8 text-foreground print:border-none print:shadow-none print:p-0">
        {/* 1. Clinic Branding & Invoice Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b border-border pb-8">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-primary text-primary-foreground font-black text-sm">
                Ψ
              </div>
              <span className="text-xl font-bold tracking-tight text-foreground">
                PSYCHESYNC
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-medium">
              Mental Healthcare & Psychological Clinic
            </p>
            <p className="text-xs text-muted-foreground">
              Level 4, Healthcare Tower, Cyberjaya, Malaysia
            </p>
            <p className="text-xs text-muted-foreground">
              contact@psychesync.clinic • +60 (3) 8900 1234
            </p>
          </div>

          <div className="text-left sm:text-right space-y-1">
            <h2 className="text-2xl font-black tracking-tight text-foreground">
              INVOICE
            </h2>
            <div className="font-mono text-sm font-bold text-primary">
              {formattedNum}
            </div>
            <div className="text-xs text-muted-foreground">
              Issue Date: {formatDate(invoice.invoice_date)}
            </div>
            <div className="text-xs text-muted-foreground">
              Due Date: Due upon receipt
            </div>
          </div>
        </div>

        {/* 2. Client & Payment Terms Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Billed To
            </span>
            <div className="text-base font-bold text-foreground">
              {clientName}
            </div>
            <div className="text-xs text-muted-foreground">
              {invoice.client?.email || "No email on record"}
            </div>
            <div className="text-xs text-muted-foreground">
              {invoice.client?.phone_number || "No contact number on record"}
            </div>
          </div>

          <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-2 text-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
              Payment Terms & Settlement
            </span>
            <p className="text-xs font-semibold text-foreground">
              Single Full Payment Policy
            </p>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Payable online via Malaysian FPX Online Banking and Credit/Debit Cards, or in-person at the clinic front desk.
            </p>
          </div>
        </div>

        {/* 3. Itemized Table */}
        <div className="overflow-x-auto border rounded-xl border-border">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10px] font-semibold">
              <tr>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3 text-center">Qty</th>
                <th className="px-5 py-3 text-right">Rate</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {invoice.items.map((item) => (
                <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-foreground">
                    <div>{item.description}</div>
                    {item.appointment && (
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        Consultation date: {formatDate(item.appointment.appointment_date)} • {item.appointment.start_time.slice(0, 5)} - {item.appointment.end_time.slice(0, 5)}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-center text-muted-foreground">
                    {item.quantity}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-muted-foreground">
                    MYR {item.unit_price.toFixed(2)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-bold text-foreground">
                    MYR {item.line_total.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 4. Financial Calculations */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pt-2">
          {/* Notes / SST Exemption Info */}
          <div className="max-w-xs space-y-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>Tax Exemption Notice</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Clinical psychological consultations, diagnostic assessments, and psychotherapeutic treatments are zero-rated / exempt from SST under Malaysian healthcare guidelines.
            </p>
          </div>

          {/* Totals Table */}
          <div className="w-full sm:w-72 space-y-2 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal:</span>
              <span className="font-mono">MYR {invoice.subtotal.toFixed(2)}</span>
            </div>

            {invoice.discount_amount > 0 && (
              <div className="flex justify-between text-destructive font-medium">
                <span>Discount:</span>
                <span className="font-mono">- MYR {invoice.discount_amount.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between text-muted-foreground">
              <span>Tax / SST (0%):</span>
              <span className="font-mono">MYR 0.00</span>
            </div>

            <div className="border-t border-border pt-2 flex justify-between text-base font-extrabold text-foreground">
              <span>Total Due:</span>
              <span className="font-mono text-primary">
                MYR {invoice.total_amount.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* 5. Payment Receipts Banner (if paid) */}
        {isPaid && invoice.payments.length > 0 && (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5 space-y-2">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-xs">
              <CheckCircle2 className="h-4 w-4" />
              <span>Official Payment Confirmation</span>
            </div>
            {invoice.payments.map((p) => (
              <div
                key={p.id}
                className="text-xs text-muted-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-1 pt-1 border-t border-emerald-500/10"
              >
                <div>
                  <span className="font-semibold text-foreground">
                    MYR {p.amount_paid.toFixed(2)}
                  </span>{" "}
                  settled via {p.payment_method.replace(/_/g, " ")}
                </div>
                <div className="font-mono text-[11px]">
                  Ref: {p.transaction_reference} • {formatDate(p.created_at)}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 6. Footer Legal Text */}
        <div className="border-t border-border pt-6 text-center text-[11px] text-muted-foreground space-y-1">
          <p>
            Official Electronic Invoice issued by PsycheSync Clinic.
          </p>
          <p>
            For any billing questions, please reach out to billing@psychesync.clinic.
          </p>
        </div>
      </div>
    </div>
  );
}
