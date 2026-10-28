"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Receipt,
  FileSpreadsheet,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatInvoiceNumber, InvoiceRecord } from "@/type/billing";
import { formatDate } from "@/util/formatter";
import { toast } from "sonner";

interface ClientInvoicesListProps {
  invoices: InvoiceRecord[];
  currentFilter: string;
  summary: {
    totalBilled: number;
    totalPaid: number;
    totalOutstanding: number;
    pendingCount: number;
  };
}

export function ClientInvoicesList({
  invoices,
  currentFilter,
  summary,
}: Readonly<ClientInvoicesListProps>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [payingId, setPayingId] = useState<string | null>(null);

  const setFilter = (status: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (status === "ALL") {
      params.delete("status");
    } else {
      params.set("status", status);
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  const filtered = invoices.filter((inv) => {
    if (currentFilter === "UNPAID") {
      return inv.invoice_status === "ISSUED" || inv.invoice_status === "DRAFT";
    }
    if (currentFilter === "PAID") {
      return inv.invoice_status === "PAID";
    }
    return true;
  });

  const handlePayOnline = async (invoiceId: string) => {
    setPayingId(invoiceId);
    try {
      const res = await fetch("/api/payments/toyyibpay/create-bill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId }),
      });

      const json = await res.json();
      if (!res.ok || !json.success || !json.checkoutUrl) {
        toast.error(json.error || "Unable to launch ToyyibPay checkout.");
        setPayingId(null);
        return;
      }

      toast.info("Redirecting to ToyyibPay secure gateway...");
      // Redirect to ToyyibPay Sandbox
      window.location.href = json.checkoutUrl;
    } catch (err) {
      console.error("Error creating ToyyibPay bill:", err);
      toast.error("Failed to connect to payment gateway.");
      setPayingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Financial Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Outstanding Balance */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 shadow-xs flex flex-col justify-between space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <CreditCard className="h-4 w-4 text-primary" />
            <span>Outstanding Balance</span>
          </span>
          <div>
            <div className="text-3xl font-extrabold text-foreground font-mono tracking-tight">
              MYR {summary.totalOutstanding.toFixed(2)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {summary.pendingCount > 0
                ? `${summary.pendingCount} unpaid invoice(s) awaiting payment`
                : "All invoices are settled in full"}
            </p>
          </div>
        </div>

        {/* Total Settled */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Total Paid to Date</span>
          </span>
          <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
            MYR {summary.totalPaid.toFixed(2)}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Settled via FPX, Card, or in-clinic
          </p>
        </div>

        {/* Total Invoiced */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            <span>Total Invoices</span>
          </span>
          <div className="text-3xl font-extrabold text-foreground font-mono">
            {invoices.length}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Clinical consultations & service bills
          </p>
        </div>
      </div>

      {/* 2. Filter Tabs */}
      <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-lg border border-border/50 text-xs w-fit">
        <button
          type="button"
          onClick={() => setFilter("ALL")}
          className={`px-3 py-1 rounded-md font-medium transition-colors ${
            currentFilter === "ALL"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          All Invoices ({invoices.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("UNPAID")}
          className={`px-3 py-1 rounded-md font-medium transition-colors ${
            currentFilter === "UNPAID"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Unpaid ({summary.pendingCount})
        </button>
        <button
          type="button"
          onClick={() => setFilter("PAID")}
          className={`px-3 py-1 rounded-md font-medium transition-colors ${
            currentFilter === "PAID"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Paid ({invoices.filter((i) => i.invoice_status === "PAID").length})
        </button>
      </div>

      {/* 3. Invoices Feed */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/20 p-12 text-center space-y-3">
          <FileSpreadsheet className="h-9 w-9 text-muted-foreground/50 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">
              No invoices found
            </p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Invoices issued by your clinician after appointments will appear here.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((inv) => {
            const formattedNum = formatInvoiceNumber(
              inv.invoice_number,
              inv.invoice_date
            );
            const isPaid = inv.invoice_status === "PAID";
            const isUnpaid =
              inv.invoice_status === "ISSUED" || inv.invoice_status === "DRAFT";

            return (
              <div
                key={inv.id}
                className="rounded-xl border border-border bg-card p-5 shadow-xs hover:border-primary/30 transition duration-150 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                {/* Left: Invoice Info & Line items */}
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-foreground text-sm">
                      {formattedNum}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-semibold border ${
                        isPaid
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                      }`}
                    >
                      {isPaid ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {inv.invoice_status}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Issued on {formatDate(inv.invoice_date)} • Due upon receipt
                  </p>

                  <div className="text-xs font-medium text-foreground pt-1">
                    {inv.items.length === 0
                      ? "Consultation Session"
                      : inv.items.map((i) => i.description).join(", ")}
                  </div>
                </div>

                {/* Right: Amount & Action Buttons */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 md:border-l md:border-border md:pl-6">
                  <div className="text-left sm:text-right">
                    <div className="text-xs text-muted-foreground">Total Due</div>
                    <div className="text-xl font-extrabold text-foreground font-mono">
                      MYR {inv.total_amount.toFixed(2)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Pay Online Button */}
                    {isUnpaid && (
                      <Button
                        size="sm"
                        disabled={payingId === inv.id}
                        onClick={() => handlePayOnline(inv.id)}
                        className="gap-1.5 text-xs h-9 font-semibold"
                      >
                        {payingId === inv.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CreditCard className="h-3.5 w-3.5" />
                        )}
                        Pay with ToyyibPay
                      </Button>
                    )}

                    {/* View Details */}
                    <Button variant="outline" size="sm" asChild className="h-9 text-xs">
                      <Link href={`/portal/invoices/${inv.id}`}>
                        <span>Details</span>
                        <ArrowRight className="h-3.5 w-3.5 ml-1" />
                      </Link>
                    </Button>

                    {/* Download PDF */}
                    <a
                      href={`/api/invoices/${inv.id}/download-pdf`}
                      download
                      title="Download PDF"
                      className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-input bg-background hover:bg-muted text-muted-foreground hover:text-foreground transition"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
