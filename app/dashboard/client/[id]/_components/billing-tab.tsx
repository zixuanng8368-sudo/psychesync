"use client";

import { useState } from "react";
import {
  CreditCard,
  Receipt,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileSpreadsheet,
} from "lucide-react";
import { ClientFinancialSummary, ClientInvoice } from "@/type/clients";
import { formatDate } from "@/util/formatter";

interface BillingTabProps {
  invoices: ClientInvoice[];
  financialSummary: ClientFinancialSummary;
}

export default function BillingTab({
  invoices,
  financialSummary,
}: Readonly<BillingTabProps>) {
  const [filter, setFilter] = useState<"ALL" | "UNPAID" | "PAID">("ALL");

  const filteredInvoices = invoices.filter((inv) => {
    if (filter === "UNPAID") {
      return inv.invoice_status === "ISSUED" || inv.invoice_status === "DRAFT";
    }
    if (filter === "PAID") {
      return inv.invoice_status === "PAID";
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Carepatron-Style Financial Overview Banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Main Outstanding Card */}
        <div className="md:col-span-2 rounded-xl border border-primary/20 bg-primary/5 p-6 shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-primary" />
              <span>Outstanding Balance</span>
            </span>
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
            Total Billed
          </span>
          <div className="text-2xl font-bold text-foreground">
            MYR {financialSummary.totalBilled.toFixed(2)}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {invoices.length} total invoices issued
          </p>
        </div>

        {/* Paid & Uninvoiced */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
            Paid to Date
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
              Invoices & Billables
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
          </div>
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center space-y-2">
            <FileSpreadsheet className="h-8 w-8 text-muted-foreground/60 mx-auto" />
            <p className="text-xs font-semibold text-foreground">
              No billable items have been found
            </p>
            <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
              Invoices generated for completed appointments will automatically appear in this ledger.
            </p>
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
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredInvoices.map((inv) => (
                  <tr
                    key={inv.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-4 py-3 font-mono font-medium text-foreground">
                      #{inv.invoice_number.toString().padStart(5, "0")}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                      {formatDate(inv.invoice_date)}
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">
                      {inv.service_name ?? "Psychological Consultation"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-semibold border ${
                          inv.invoice_status === "PAID"
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                            : inv.invoice_status === "ISSUED"
                            ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                            : "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20"
                        }`}
                      >
                        {inv.invoice_status === "PAID" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {inv.invoice_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-foreground whitespace-nowrap">
                      MYR {inv.total_amount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
