"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  Receipt,
  CheckCircle2,
  Clock,
  Ban,
  FileSpreadsheet,
  Plus,
  Download,
  DollarSign,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClientFinancialSummary, ClientInvoice } from "@/type/clients";
import { formatDate } from "@/util/formatter";
import { formatInvoiceNumber, InvoiceRecord } from "@/type/billing";
import { CreateInvoiceDialog } from "./create-invoice-dialog";
import { RecordPaymentDialog } from "./record-payment-dialog";
import { toast } from "sonner";

interface BillingTabProps {
  clientId?: string;
  clientName?: string;
  invoices: ClientInvoice[];
  financialSummary: ClientFinancialSummary;
}

export default function BillingTab({
  clientId,
  clientName = "Client",
  invoices,
  financialSummary,
}: Readonly<BillingTabProps>) {
  const router = useRouter();
  const [filter, setFilter] = useState<"ALL" | "UNPAID" | "PAID" | "VOID">("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);
  const [voidingId, setVoidingId] = useState<string | null>(null);

  const filteredInvoices = invoices.filter((inv) => {
    if (filter === "UNPAID") {
      return inv.invoice_status === "ISSUED" || inv.invoice_status === "DRAFT";
    }
    if (filter === "PAID") {
      return inv.invoice_status === "PAID";
    }
    if (filter === "VOID") {
      return inv.invoice_status === "VOID";
    }
    return true;
  });

  const handleRecordPayment = (inv: ClientInvoice) => {
    // Map ClientInvoice to partial InvoiceRecord for the modal
    const record: InvoiceRecord = {
      id: inv.id,
      invoice_number: inv.invoice_number,
      invoice_date: inv.invoice_date,
      subtotal: inv.subtotal,
      discount_amount: inv.discount_amount,
      total_amount: inv.total_amount,
      invoice_status: inv.invoice_status as InvoiceRecord["invoice_status"],
      created_at: inv.invoice_date,
      updated_at: inv.invoice_date,
      items: [],
      payments: [],
    };
    setSelectedInvoice(record);
    setRecordOpen(true);
  };

  const handleVoid = async (invoiceId: string, invoiceNum: number) => {
    const formatted = formatInvoiceNumber(invoiceNum);
    if (!confirm(`Are you sure you want to VOID invoice ${formatted}? Any linked sessions will be reverted to UNBILLED.`)) {
      return;
    }

    setVoidingId(invoiceId);
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/void`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.error || "Failed to void invoice.");
        return;
      }

      toast.success(`Invoice ${formatted} has been voided.`);
      router.refresh();
    } catch (err) {
      console.error("Error voiding invoice:", err);
      toast.error("Failed to void invoice.");
    } finally {
      setVoidingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Financial Overview Banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Main Outstanding Card */}
        <div className="md:col-span-2 rounded-xl border border-primary/20 bg-primary/5 p-6 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-primary" />
              <span>Outstanding Balance</span>
            </span>
            {clientId && (
              <Button
                size="sm"
                onClick={() => setCreateOpen(true)}
                className="gap-1.5 text-xs h-8 shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Issue Invoice
              </Button>
            )}
          </div>

          <div>
            <div className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
              MYR {financialSummary.totalPending.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Unpaid invoices awaiting client settlement
            </p>
          </div>
        </div>

        {/* Total Billed */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
            Total Invoiced
          </span>
          <div className="text-2xl font-bold text-foreground">
            MYR {financialSummary.totalBilled.toFixed(2)}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {invoices.length} total bills issued
          </p>
        </div>

        {/* Paid & Uninvoiced */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
            Total Paid to Date
          </span>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            MYR {financialSummary.totalPaid.toFixed(2)}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {financialSummary.uninvoicedCount} unbilled consultation sessions
          </p>
        </div>
      </div>

      {/* Invoices Ledger */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs space-y-4 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-primary" />
            <h3 className="text-base font-semibold text-foreground">
              Invoices & Billables Ledger
            </h3>
          </div>

          <div className="flex items-center gap-1.5 bg-muted/50 p-1 rounded-lg border border-border/50 text-xs">
            <button
              type="button"
              onClick={() => setFilter("ALL")}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                filter === "ALL"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All ({invoices.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("UNPAID")}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                filter === "UNPAID"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Unpaid
            </button>
            <button
              type="button"
              onClick={() => setFilter("PAID")}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                filter === "PAID"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Paid
            </button>
            <button
              type="button"
              onClick={() => setFilter("VOID")}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                filter === "VOID"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Void
            </button>
          </div>
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center space-y-3">
            <FileSpreadsheet className="h-8 w-8 text-muted-foreground/60 mx-auto" />
            <div className="space-y-1">
              <p className="text-xs font-semibold text-foreground">
                No invoices found in this view
              </p>
              <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                Invoices generated for consultations or custom services will appear here.
              </p>
            </div>
            {clientId && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setCreateOpen(true)}
                className="gap-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Create First Invoice
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase text-[10px] font-semibold">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Description / Service</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredInvoices.map((inv) => {
                  const formattedNum = formatInvoiceNumber(
                    inv.invoice_number,
                    inv.invoice_date
                  );
                  const isUnpaid =
                    inv.invoice_status === "ISSUED" || inv.invoice_status === "DRAFT";
                  const isPaid = inv.invoice_status === "PAID";
                  const isVoid = inv.invoice_status === "VOID";

                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-medium text-foreground">
                        {formattedNum}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {formatDate(inv.invoice_date)}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {inv.service_name ?? "Clinical Consultation / Services"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-semibold border ${
                            isPaid
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                              : isUnpaid
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                              : "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20"
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : isUnpaid ? (
                            <Clock className="h-3 w-3" />
                          ) : (
                            <Ban className="h-3 w-3" />
                          )}
                          {inv.invoice_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-foreground whitespace-nowrap">
                        MYR {inv.total_amount.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Record Payment Button */}
                          {isUnpaid && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => handleRecordPayment(inv)}
                              className="h-7 text-[11px] gap-1 text-emerald-700 border-emerald-500/30 hover:bg-emerald-500/10"
                            >
                              <DollarSign className="h-3 w-3" />
                              Record Payment
                            </Button>
                          )}

                          {/* Download PDF Button */}
                          <a
                            href={`/api/invoices/${inv.id}/download-pdf`}
                            download
                            className="inline-flex items-center justify-center h-7 px-2.5 rounded-md border text-[11px] font-medium transition-colors border-input bg-background hover:bg-muted text-foreground gap-1"
                          >
                            <Download className="h-3 w-3" />
                            PDF
                          </a>

                          {/* Void Button */}
                          {isUnpaid && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={voidingId === inv.id}
                              onClick={() => handleVoid(inv.id, inv.invoice_number)}
                              className="h-7 text-[11px] text-destructive hover:bg-destructive/10"
                            >
                              <AlertTriangle className="h-3 w-3" />
                              Void
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dialog Modals */}
      {clientId && (
        <CreateInvoiceDialog
          clientId={clientId}
          clientName={clientName}
          open={createOpen}
          onOpenChange={setCreateOpen}
        />
      )}

      {selectedInvoice && (
        <RecordPaymentDialog
          invoice={selectedInvoice}
          open={recordOpen}
          onOpenChange={setRecordOpen}
        />
      )}
    </div>
  );
}
