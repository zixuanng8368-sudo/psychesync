import { Skeleton } from "@/components/ui/skeleton";
import { DollarSign, Clock, FileText, Search, CreditCard } from "lucide-react";

/**
 * Precision Skeleton for Practitioner & Admin Invoices Ledger
 * Preserves structural metric cards, table headers, and layout to prevent CLS.
 */
export function InvoicesLedgerSkeleton() {
  return (
    <div className="space-y-6">
      {/* Financial Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Revenue Collected */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Total Revenue Collected
            </span>
            <DollarSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">MYR</span>
            <Skeleton className="h-7 w-24" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            From completed client payments
          </span>
        </div>

        {/* Card 2: Pending Receivables */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Pending Receivables
            </span>
            <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">MYR</span>
            <Skeleton className="h-7 w-20" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            Awaiting client settlement
          </span>
        </div>

        {/* Card 3: Invoices Overview */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Total Invoices Issued
            </span>
            <FileText className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <Skeleton className="h-7 w-12" />
            <Skeleton className="h-4 w-28" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            Issued across clinic consultations
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
          <div className="h-9 w-full rounded-md border border-input bg-background/50 pl-9 pr-4 flex items-center">
            <Skeleton className="h-4 w-32" />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {["All", "Issued", "Paid", "Draft", "Void"].map((status) => (
            <div
              key={status}
              className="px-3 py-1.5 rounded-lg border border-border/60 bg-muted/30 text-xs font-medium text-muted-foreground/60 flex items-center justify-center min-w-[54px]"
            >
              {status}
            </div>
          ))}
        </div>
      </div>

      {/* Invoices Ledger Table Skeleton */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/40 border-b border-border text-xs text-muted-foreground font-medium">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Issue Date</th>
                <th className="px-4 py-3">Consultations</th>
                <th className="px-4 py-3 text-right">Total Amount</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3.5">
                    <Skeleton className="h-4 w-24" />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-7 w-7 rounded-full" />
                      <div className="space-y-1">
                        <Skeleton className="h-3.5 w-28" />
                        <Skeleton className="h-2.5 w-36" />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <Skeleton className="h-4 w-20" />
                  </td>
                  <td className="px-4 py-3.5">
                    <Skeleton className="h-4 w-32" />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="flex justify-end">
                      <Skeleton className="h-4 w-16" />
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <div className="flex justify-center">
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Skeleton className="h-8 w-16 rounded-md" />
                      <Skeleton className="h-8 w-8 rounded-md" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/**
 * Precision Skeleton for Client Portal Invoices List
 */
export function ClientInvoicesSkeleton() {
  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Total Billed */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <span className="text-xs font-medium text-muted-foreground">Total Billed</span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">MYR</span>
            <Skeleton className="h-7 w-20" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            Total consultation billings
          </span>
        </div>

        {/* Card 2: Total Settled */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <span className="text-xs font-medium text-muted-foreground">Total Settled</span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">MYR</span>
            <Skeleton className="h-7 w-20" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            Successfully paid invoices
          </span>
        </div>

        {/* Card 3: Outstanding Due */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          <span className="text-xs font-medium text-muted-foreground">Outstanding Due</span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">MYR</span>
            <Skeleton className="h-7 w-20" />
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            Pending settlement
          </span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        {["All Invoices", "Awaiting Payment", "Settled"].map((tab) => (
          <div
            key={tab}
            className="px-3.5 py-1.5 rounded-lg border border-border/50 bg-muted/20 text-xs font-medium text-muted-foreground/60"
          >
            {tab}
          </div>
        ))}
      </div>

      {/* Invoice Cards */}
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-36" />
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-border/60">
              <div className="text-right">
                <span className="text-xs text-muted-foreground block">Amount</span>
                <Skeleton className="h-6 w-20 mt-1" />
              </div>
              <Skeleton className="h-9 w-28 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Precision Skeleton for Single Invoice Detail View
 */
export function InvoiceDetailSkeleton() {
  return (
    <div className="space-y-6 max-w-4xl">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-8 w-28" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      </div>

      {/* Invoice Card */}
      <div className="rounded-xl border border-border bg-card p-8 shadow-xs space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-border">
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="text-right space-y-1.5">
            <Skeleton className="h-7 w-20 rounded-full ml-auto" />
            <Skeleton className="h-4 w-32 ml-auto" />
          </div>
        </div>

        {/* Addresses / Party Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Billed To
            </span>
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="space-y-2 sm:text-right">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Clinic & Remittance
            </span>
            <Skeleton className="h-5 w-32 sm:ml-auto" />
            <Skeleton className="h-4 w-44 sm:ml-auto" />
            <Skeleton className="h-4 w-40 sm:ml-auto" />
          </div>
        </div>

        {/* Items Table */}
        <div className="space-y-3">
          <div className="rounded-lg border border-border overflow-hidden">
            <div className="bg-muted/40 px-4 py-2.5 flex justify-between text-xs font-medium text-muted-foreground">
              <span>Item & Description</span>
              <div className="flex gap-8">
                <span>Qty</span>
                <span>Unit Price</span>
                <span>Total</span>
              </div>
            </div>
            <div className="divide-y divide-border p-4 space-y-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="flex justify-between items-center pt-2">
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <div className="flex gap-8">
                    <Skeleton className="h-4 w-6" />
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Totals Box */}
        <div className="flex justify-end pt-4">
          <div className="w-64 space-y-2.5">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Subtotal</span>
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Discount</span>
              <Skeleton className="h-4 w-12" />
            </div>
            <div className="flex justify-between text-sm font-semibold border-t border-border pt-2">
              <span>Total Payable</span>
              <Skeleton className="h-5 w-20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Precision Skeleton for Clinic Financial & Operational Reports
 */
export function ReportsMetricsSkeleton() {
  return (
    <div className="space-y-6">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-3"
          >
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4 rounded" />
              <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="h-8 w-36" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>

      {/* 2 Breakdown Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
          <Skeleton className="h-5 w-48" />
          <div className="space-y-3">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-4">
          <Skeleton className="h-5 w-48" />
          <div className="space-y-3">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
