import { Skeleton } from "@/components/ui/skeleton";
import {
  DollarSign,
  Clock,
  Search,
  CreditCard,
  TrendingUp,
  Receipt,
  Building2,
  Banknote,
  CheckCircle2,
} from "lucide-react";

/**
 * Precision Skeleton for Practitioner & Admin Invoices Ledger
 * Matches 1:1 the exact card order, metrics styling, filter pills, and 7-column table layout in invoices-ledger-view.tsx.
 */
export function InvoicesLedgerSkeleton() {
  return (
    <div className="space-y-6">
      {/* 1. Metric Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Outstanding Balance */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 shadow-xs flex flex-col justify-between space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-primary" />
            <span>Outstanding Balance</span>
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-foreground">MYR</span>
            <Skeleton className="h-8 w-28" />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Awaiting client settlement
          </p>
        </div>

        {/* Card 2: Total Collected */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Total Collected</span>
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">MYR</span>
            <Skeleton className="h-8 w-28" />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Paid invoices to date
          </p>
        </div>

        {/* Card 3: Unbilled Sessions */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            <span>Unbilled Sessions</span>
          </span>
          <Skeleton className="h-9 w-14" />
          <p className="text-[11px] text-muted-foreground">
            Sessions pending invoice creation
          </p>
        </div>
      </div>

      {/* 2. Filter Bar: Search + Segmented Status Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground/50" />
          <div className="pl-9 h-9 w-full rounded-md border border-input bg-background/50 flex items-center">
            <Skeleton className="h-4 w-44" />
          </div>
        </div>

        {/* Segmented Status Tabs: ALL, ISSUED, PAID, VOID */}
        <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-lg border border-border/50 text-xs self-start sm:self-auto">
          {["All", "Issued", "Paid", "Void"].map((st) => (
            <div
              key={st}
              className="px-3 py-1 rounded-md text-xs font-medium text-muted-foreground/60 min-w-[50px] text-center"
            >
              {st}
            </div>
          ))}
        </div>
      </div>

      {/* 3. Invoices Ledger Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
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
              {Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="hover:bg-muted/20 transition-colors">
                  {/* Col 1: Invoice # */}
                  <td className="px-4 py-3">
                    <Skeleton className="h-4 w-20" />
                  </td>
                  {/* Col 2: Date */}
                  <td className="px-4 py-3 text-muted-foreground">
                    <Skeleton className="h-3.5 w-16" />
                  </td>
                  {/* Col 3: Client */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-6 w-6 rounded-full" />
                      <div className="space-y-1">
                        <Skeleton className="h-3.5 w-24" />
                        <Skeleton className="h-2.5 w-32" />
                      </div>
                    </div>
                  </td>
                  {/* Col 4: Items / Services */}
                  <td className="px-4 py-3">
                    <Skeleton className="h-3.5 w-36" />
                  </td>
                  {/* Col 5: Status */}
                  <td className="px-4 py-3">
                    <Skeleton className="h-5 w-14 rounded-sm" />
                  </td>
                  {/* Col 6: Total Amount */}
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end">
                      <Skeleton className="h-4 w-18" />
                    </div>
                  </td>
                  {/* Col 7: Actions */}
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Skeleton className="h-7 w-24 rounded-md" />
                      <Skeleton className="h-7 w-12 rounded-md" />
                      <Skeleton className="h-7 w-12 rounded-md" />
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
 * Matches 1:1 the exact card styling, metrics, segmented tabs, and responsive layout in client-invoices-list.tsx.
 */
export function ClientInvoicesSkeleton() {
  return (
    <div className="space-y-6">
      {/* 1. Financial Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Outstanding Balance */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 shadow-xs flex flex-col justify-between space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <CreditCard className="h-4 w-4 text-primary" />
            <span>Outstanding Balance</span>
          </span>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-foreground tracking-tight">MYR</span>
              <Skeleton className="h-8 w-24" />
            </div>
            <Skeleton className="h-3 w-40 mt-1" />
          </div>
        </div>

        {/* Card 2: Total Settled */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Total Paid to Date</span>
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">MYR</span>
            <Skeleton className="h-8 w-24" />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Settled via FPX, Card, or in-clinic
          </p>
        </div>

        {/* Card 3: Total Invoices */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            <span>Total Invoices</span>
          </span>
          <Skeleton className="h-9 w-12" />
          <p className="text-[11px] text-muted-foreground">
            Clinical consultations & service bills
          </p>
        </div>
      </div>

      {/* 2. Filter Tabs (Segmented Button Group) */}
      <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-lg border border-border/50 text-xs w-fit">
        <div className="px-3 py-1 rounded-md text-xs font-medium text-muted-foreground/60">
          All Invoices
        </div>
        <div className="px-3 py-1 rounded-md text-xs font-medium text-muted-foreground/60">
          Awaiting Payment
        </div>
        <div className="px-3 py-1 rounded-md text-xs font-medium text-muted-foreground/60">
          Settled
        </div>
      </div>

      {/* 3. Invoice Item Cards */}
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            {/* Left: Invoice Info & Line items */}
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-5 w-16 rounded-sm" />
              </div>
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3.5 w-52 mt-1" />
            </div>

            {/* Right: Amount & Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 md:border-l md:border-border md:pl-6">
              <div className="text-left sm:text-right space-y-1">
                <span className="text-xs text-muted-foreground block">Total Due</span>
                <div className="flex items-baseline gap-1 sm:justify-end">
                  <span className="text-xl font-extrabold text-foreground">MYR</span>
                  <Skeleton className="h-6 w-18" />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Skeleton className="h-9 w-36 rounded-md" />
                <Skeleton className="h-9 w-20 rounded-md" />
                <Skeleton className="h-9 w-9 rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Precision Skeleton for Single Invoice Detail View
 * Matches 1:1 the layout, typography, and sections of invoice-detail-view.tsx.
 */
export function InvoiceDetailSkeleton() {
  return (
    <div className="space-y-6 max-w-4xl">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-6 w-18 rounded-sm" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-20 rounded-md" />
          <Skeleton className="h-9 w-28 rounded-md" />
          <Skeleton className="h-9 w-36 rounded-md" />
        </div>
      </div>

      {/* Invoice Card */}
      <div className="rounded-xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-border">
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-3.5 w-48" />
          </div>
          <div className="text-right space-y-1.5">
            <Skeleton className="h-6 w-20 rounded-sm sm:ml-auto" />
            <Skeleton className="h-3.5 w-32 sm:ml-auto" />
          </div>
        </div>

        {/* Addresses / Party Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Billed To
            </span>
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-3.5 w-32" />
          </div>
          <div className="space-y-2 sm:text-right">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Clinic & Remittance
            </span>
            <Skeleton className="h-5 w-36 sm:ml-auto" />
            <Skeleton className="h-3.5 w-48 sm:ml-auto" />
            <Skeleton className="h-3.5 w-32 sm:ml-auto" />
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
 * Matches the exact card grid and breakdown sections of the live reports dashboard.
 */
export function ReportsMetricsSkeleton() {
  return (
    <div className="space-y-6">
      {/* 1. Top KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Collected */}
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5 shadow-xs flex flex-col justify-between space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <DollarSign className="h-4 w-4" />
            <span>Total Collected</span>
          </span>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-muted-foreground">MYR</span>
              <Skeleton className="h-9 w-28" />
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Confirmed settlements to date
            </p>
          </div>
        </div>

        {/* Outstanding Receivables */}
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5 shadow-xs flex flex-col justify-between space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            <span>Pending Receivables</span>
          </span>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-muted-foreground">MYR</span>
              <Skeleton className="h-9 w-28" />
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Issued invoices awaiting settlement
            </p>
          </div>
        </div>

        {/* Settlement Rate */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-primary" />
            <span>Settlement Rate</span>
          </span>
          <div>
            <div className="flex items-baseline gap-1">
              <Skeleton className="h-9 w-16" />
              <span className="text-xl font-bold text-muted-foreground">%</span>
            </div>
            <Skeleton className="h-3 w-36 mt-1.5" />
          </div>
        </div>

        {/* Unbilled Sessions */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            <span>Unbilled Sessions</span>
          </span>
          <div>
            <Skeleton className="h-9 w-16" />
            <p className="text-[11px] text-muted-foreground mt-1">
              Consultations pending bill issuance
            </p>
          </div>
        </div>
      </div>

      {/* 2. Payment Channels Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* FPX Online Banking */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-sky-600" />
              <span>Online Banking (FPX)</span>
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-700">
              ToyyibPay
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold text-muted-foreground">MYR</span>
            <Skeleton className="h-8 w-28" />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Processed via Malaysian direct bank FPX transfers
          </p>
        </div>

        {/* Card Terminal & Online */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-indigo-600" />
              <span>Credit & Debit Cards</span>
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700">
              Online / Terminal
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold text-muted-foreground">MYR</span>
            <Skeleton className="h-8 w-28" />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Settled via Visa/Mastercard online and front desk POS
          </p>
        </div>

        {/* Front Desk Cash */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Banknote className="h-4 w-4 text-emerald-600" />
              <span>In-Clinic Cash</span>
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700">
              Front Desk
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold text-muted-foreground">MYR</span>
            <Skeleton className="h-8 w-28" />
          </div>
          <p className="text-[11px] text-muted-foreground">
            Direct physical cash settlements at clinic reception
          </p>
        </div>
      </div>
    </div>
  );
}
