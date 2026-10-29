import {
  Banknote,
  Building2,
  CreditCard,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ReportFinancialMetrics } from "@/type/reports";

interface ReportFinancialTabProps {
  financial: ReportFinancialMetrics;
  isAdmin: boolean;
}

export function ReportFinancialTab({
  financial,
  isAdmin,
}: Readonly<ReportFinancialTabProps>) {
  const totalPaymentSum =
    financial.paymentMethodBreakdown.onlineBanking +
    financial.paymentMethodBreakdown.card +
    financial.paymentMethodBreakdown.cash;

  const fpxPercent =
    totalPaymentSum > 0
      ? Math.round(
          (financial.paymentMethodBreakdown.onlineBanking / totalPaymentSum) *
            100
        )
      : 0;

  const cardPercent =
    totalPaymentSum > 0
      ? Math.round(
          (financial.paymentMethodBreakdown.card / totalPaymentSum) * 100
        )
      : 0;

  const cashPercent =
    totalPaymentSum > 0
      ? Math.round(
          (financial.paymentMethodBreakdown.cash / totalPaymentSum) * 100
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Payment Channels Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* FPX */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-sky-600" />
              <span>Online Banking (FPX)</span>
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-400">
              ToyyibPay
            </span>
          </div>
          <div className="text-2xl font-bold text-foreground font-mono">
            MYR {financial.paymentMethodBreakdown.onlineBanking.toFixed(2)}
          </div>
          <div className="space-y-1">
            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-sky-500 h-1.5 rounded-full transition-all"
                style={{ width: `${fpxPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-muted-foreground flex justify-between">
              <span>Malaysian direct bank transfers</span>
              <span className="font-medium text-foreground">{fpxPercent}%</span>
            </p>
          </div>
        </div>

        {/* Card */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-indigo-600" />
              <span>Credit & Debit Cards</span>
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-400">
              Terminal / Online
            </span>
          </div>
          <div className="text-2xl font-bold text-foreground font-mono">
            MYR {financial.paymentMethodBreakdown.card.toFixed(2)}
          </div>
          <div className="space-y-1">
            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-indigo-500 h-1.5 rounded-full transition-all"
                style={{ width: `${cardPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-muted-foreground flex justify-between">
              <span>Visa, Mastercard & online cards</span>
              <span className="font-medium text-foreground">{cardPercent}%</span>
            </p>
          </div>
        </div>

        {/* Cash */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Banknote className="h-4 w-4 text-emerald-600" />
              <span>In-Clinic Cash</span>
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
              Front Desk
            </span>
          </div>
          <div className="text-2xl font-bold text-foreground font-mono">
            MYR {financial.paymentMethodBreakdown.cash.toFixed(2)}
          </div>
          <div className="space-y-1">
            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-500 h-1.5 rounded-full transition-all"
                style={{ width: `${cashPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-muted-foreground flex justify-between">
              <span>Direct cash settlements</span>
              <span className="font-medium text-foreground">{cashPercent}%</span>
            </p>
          </div>
        </div>
      </div>

      {/* Unbilled Alert Strip & Invoices Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Unbilled Summary Card */}
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-400 font-semibold text-sm">
              <AlertCircle className="h-4 w-4" />
              <span>Pending Billing Issuance</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Completed consultations that have not yet had an invoice issued.
            </p>

            <div className="mt-4 space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-muted-foreground">Unbilled Sessions:</span>
                <span className="text-2xl font-bold font-mono text-foreground">
                  {financial.totalUnbilledAppointments}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-muted-foreground">Estimated Revenue:</span>
                <span className="text-lg font-bold font-mono text-amber-700 dark:text-amber-400">
                  MYR {financial.unbilledPotentialRevenue.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="w-full gap-2 text-xs border-amber-500/30 hover:bg-amber-500/10"
          >
            <Link href={isAdmin ? "/admin/invoices" : "/dashboard/invoices"}>
              <span>Manage Invoices</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {/* Recent Invoices Table */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Recent Invoices
              </h2>
              <p className="text-xs text-muted-foreground">
                Latest billing records for this reporting scope
              </p>
            </div>
            <Button asChild variant="ghost" size="sm" className="text-xs gap-1">
              <Link href={isAdmin ? "/admin/invoices" : "/dashboard/invoices"}>
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          {financial.recentInvoices.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground border border-dashed rounded-lg">
              No invoices found for this scope and period.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                  <tr>
                    <th className="pb-2 font-medium">Invoice #</th>
                    <th className="pb-2 font-medium">Client</th>
                    <th className="pb-2 font-medium">Date</th>
                    <th className="pb-2 font-medium text-right">Amount</th>
                    <th className="pb-2 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {financial.recentInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-muted/50 transition-colors">
                      <td className="py-2.5 font-mono font-medium text-foreground">
                        INV-{inv.invoiceNumber}
                      </td>
                      <td className="py-2.5 text-foreground">{inv.clientName}</td>
                      <td className="py-2.5 text-muted-foreground">{inv.date}</td>
                      <td className="py-2.5 text-right font-mono font-semibold text-foreground">
                        MYR {inv.amount.toFixed(2)}
                      </td>
                      <td className="py-2.5 text-right">
                        <span
                          className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            inv.status === "PAID"
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                              : inv.status === "ISSUED"
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
