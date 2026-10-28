import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getClinicFinancialMetrics } from "@/data-access/billing";
import {
  DollarSign,
  CreditCard,
  Clock,
  Receipt,
  Building2,
  Banknote,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ReportsMetricsSkeleton } from "@/components/invoices/invoices-skeleton";

export default async function AdminReportsPage() {
  await requireRole(["ADMIN"]);

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      {/* Page Header - Immediately visible without waiting for DB */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Clinic Financial & Operational Reports
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Real-time revenue metrics, collection status, settlement channels, and billable workloads.
          </p>
        </div>

        <Button asChild size="sm" variant="outline" className="gap-2 text-xs h-9">
          <Link href="/admin/invoices">
            <span>View All Invoices</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      {/* Streaming Suspense Boundary */}
      <Suspense fallback={<ReportsMetricsSkeleton />}>
        <AdminReportsContent />
      </Suspense>
    </main>
  );
}

async function AdminReportsContent() {
  const metrics = await getClinicFinancialMetrics();

  const settlementRate =
    metrics.totalInvoicesIssued > 0
      ? Math.round(
          (metrics.totalPaidInvoices / metrics.totalInvoicesIssued) * 100
        )
      : 100;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Collected */}
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5 shadow-xs flex flex-col justify-between space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <DollarSign className="h-4 w-4" />
            <span>Total Collected</span>
          </span>
          <div>
            <div className="text-3xl font-extrabold text-foreground font-mono tracking-tight">
              MYR {metrics.totalRevenueCollected.toFixed(2)}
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
            <div className="text-3xl font-extrabold text-foreground font-mono tracking-tight">
              MYR {metrics.totalPendingReceivables.toFixed(2)}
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
            <div className="text-3xl font-extrabold text-foreground font-mono tracking-tight">
              {settlementRate}%
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {metrics.totalPaidInvoices} of {metrics.totalInvoicesIssued} invoices settled
            </p>
          </div>
        </div>

        {/* Unbilled Sessions */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            <span>Unbilled Sessions</span>
          </span>
          <div>
            <div className="text-3xl font-extrabold text-foreground font-mono tracking-tight">
              {metrics.totalUnbilledAppointments}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Consultations pending bill issuance
            </p>
          </div>
        </div>
      </div>

      {/* Payment Channels Breakdown */}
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
          <div className="text-2xl font-bold text-foreground font-mono">
            MYR {metrics.paymentMethodBreakdown.onlineBanking.toFixed(2)}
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
          <div className="text-2xl font-bold text-foreground font-mono">
            MYR {metrics.paymentMethodBreakdown.card.toFixed(2)}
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
          <div className="text-2xl font-bold text-foreground font-mono">
            MYR {metrics.paymentMethodBreakdown.cash.toFixed(2)}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Direct physical cash settlements at clinic reception
          </p>
        </div>
      </div>
    </div>
  );
}
