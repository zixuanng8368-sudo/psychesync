"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  Ban,
  Search,
  Download,
  DollarSign,
  AlertTriangle,
  FileSpreadsheet,
  Receipt,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ClinicFinancialMetrics,
  formatInvoiceNumber,
  InvoiceRecord,
} from "@/type/billing";
import { formatDate } from "@/util/formatter";
import { RecordPaymentDialog } from "@/app/dashboard/client/[id]/_components/record-payment-dialog";
import { toast } from "sonner";
import Link from "next/link";

interface InvoicesLedgerViewProps {
  invoices: InvoiceRecord[];
  metrics: ClinicFinancialMetrics;
  currentSearch: string;
  currentStatus: string;
  role: "PRACTITIONER" | "ADMIN";
}

export function InvoicesLedgerView({
  invoices,
  metrics,
  currentSearch,
  currentStatus,
  role,
}: Readonly<InvoicesLedgerViewProps>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchVal, setSearchVal] = useState(currentSearch);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);
  const [recordOpen, setRecordOpen] = useState(false);
  const [voidingId, setVoidingId] = useState<string | null>(null);

  const updateFilters = (newStatus?: string, newSearch?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (newStatus !== undefined) {
      if (newStatus === "ALL") params.delete("status");
      else params.set("status", newStatus);
    }
    if (newSearch !== undefined) {
      if (!newSearch.trim()) params.delete("search");
      else params.set("search", newSearch.trim());
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters(undefined, searchVal);
  };

  const handleVoid = async (inv: InvoiceRecord) => {
    const formatted = formatInvoiceNumber(inv.invoice_number, inv.invoice_date);
    if (!confirm(`Are you sure you want to VOID invoice ${formatted}? Any linked sessions will be reverted to UNBILLED.`)) {
      return;
    }

    setVoidingId(inv.id);
    try {
      const res = await fetch(`/api/invoices/${inv.id}/void`, {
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
      {/* 1. Metric Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Outstanding Receivables */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 shadow-xs flex flex-col justify-between space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-primary" />
            <span>Outstanding Balance</span>
          </span>
          <div className="text-3xl font-extrabold text-foreground font-mono">
            MYR {metrics.totalPendingReceivables.toFixed(2)}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Awaiting client settlement
          </p>
        </div>

        {/* Total Collected */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Total Collected</span>
          </span>
          <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
            MYR {metrics.totalRevenueCollected.toFixed(2)}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {metrics.totalPaidInvoices} paid invoices to date
          </p>
        </div>

        {/* Unbilled Consultations */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            <span>Unbilled Sessions</span>
          </span>
          <div className="text-3xl font-extrabold text-foreground font-mono">
            {metrics.totalUnbilledAppointments}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Sessions pending invoice creation
          </p>
        </div>
      </div>

      {/* 2. Filter Bar: Search + Segmented Status Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by invoice # or client name..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </form>

        <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-lg border border-border/50 text-xs self-start sm:self-auto">
          {(["ALL", "ISSUED", "PAID", "VOID"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => updateFilters(st)}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                currentStatus === st
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {st === "ISSUED" ? "Unpaid" : st.charAt(0) + st.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Invoices Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
        {invoices.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileSpreadsheet className="h-9 w-9 text-muted-foreground/50 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                No invoices match your criteria
              </p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {currentSearch
                  ? `No invoices found matching "${currentSearch}". Try clearing your search.`
                  : "Issued invoices for consultations will appear in this ledger."}
              </p>
            </div>
            {currentSearch && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchVal("");
                  updateFilters(undefined, "");
                }}
                className="text-xs"
              >
                Clear Search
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
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Items / Services</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Total Amount</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((inv) => {
                  const formattedNum = formatInvoiceNumber(
                    inv.invoice_number,
                    inv.invoice_date
                  );
                  const isPaid = inv.invoice_status === "PAID";
                  const isUnpaid =
                    inv.invoice_status === "ISSUED" || inv.invoice_status === "DRAFT";
                  const isVoid = inv.invoice_status === "VOID";

                  const clientName = inv.client
                    ? [inv.client.first_name, inv.client.middle_name, inv.client.last_name]
                        .filter(Boolean)
                        .join(" ")
                    : "Walk-In Client";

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
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-primary text-[10px] font-bold">
                            {inv.client?.first_name?.[0] || "C"}
                          </div>
                          <div>
                            {inv.client_id ? (
                              <Link
                                href={`/${role.toLowerCase()}/client/${inv.client_id}`}
                                className="font-medium text-foreground hover:text-primary transition underline-offset-2 hover:underline"
                              >
                                {clientName}
                              </Link>
                            ) : (
                              <span className="font-medium text-foreground">
                                {clientName}
                              </span>
                            )}
                            {inv.client?.email && (
                              <div className="text-[10px] text-muted-foreground">
                                {inv.client.email}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground max-w-xs truncate">
                        {inv.items.length === 0
                          ? "Clinical Consultation"
                          : inv.items.length === 1
                          ? inv.items[0].description
                          : `${inv.items[0].description} +${inv.items.length - 1} more`}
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
                      <td className="px-4 py-3 text-right font-bold text-foreground font-mono whitespace-nowrap">
                        MYR {inv.total_amount.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {isUnpaid && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedInvoice(inv);
                                setRecordOpen(true);
                              }}
                              className="h-7 text-[11px] gap-1 text-emerald-700 border-emerald-500/30 hover:bg-emerald-500/10"
                            >
                              <DollarSign className="h-3 w-3" />
                              Record Payment
                            </Button>
                          )}

                          <a
                            href={`/api/invoices/${inv.id}/download-pdf`}
                            download
                            className="inline-flex items-center justify-center h-7 px-2.5 rounded-md border text-[11px] font-medium transition-colors border-input bg-background hover:bg-muted text-foreground gap-1"
                          >
                            <Download className="h-3 w-3" />
                            PDF
                          </a>

                          {isUnpaid && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={voidingId === inv.id}
                              onClick={() => handleVoid(inv)}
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

      {/* Record Payment Dialog */}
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
