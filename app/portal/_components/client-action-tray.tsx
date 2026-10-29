import Link from "next/link";
import {
  ClientPendingAssessmentItem,
  ClientUnpaidInvoiceItem,
} from "@/type/dashboard";
import { formatDate, formatPrice } from "@/util/formatter";
import { Button } from "@/components/ui/button";
import {
  ClipboardList,
  Receipt,
  ArrowRight,
  Clock,
  CheckCircle2,
  CreditCard,
} from "lucide-react";

interface ClientActionTrayProps {
  pendingAssessments: ClientPendingAssessmentItem[];
  unpaidInvoices: ClientUnpaidInvoiceItem[];
}

export function ClientActionTray({
  pendingAssessments,
  unpaidInvoices,
}: ClientActionTrayProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* 1. CLINICAL QUESTIONNAIRES */}
      <div className="rounded-xl border bg-card p-5 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-semibold tracking-tight">Assigned Questionnaires</h3>
            </div>
            {pendingAssessments.length > 0 ? (
              <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                {pendingAssessments.length} Due
              </span>
            ) : (
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Up to date
              </span>
            )}
          </div>

          <div className="mt-3">
            {pendingAssessments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <CheckCircle2 className="h-7 w-7 text-emerald-500 mb-1.5" />
                <p className="text-xs font-medium">No pending questionnaires</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  You have completed all clinical measures assigned by your clinician.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingAssessments.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
                  >
                    <div className="space-y-0.5">
                      <h4 className="font-semibold text-xs text-foreground">{item.title}</h4>
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {item.estimatedMinutes ? `~${item.estimatedMinutes} mins` : "Standard"}
                        </span>
                        {item.dueDate && (
                          <>
                            <span>•</span>
                            <span>Due: {formatDate(item.dueDate)}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <Button asChild size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white shrink-0">
                      <Link href={`/portal/assessments/${item.id}/take`}>
                        <span>Take</span>
                        <ArrowRight className="h-3 w-3 ml-1" />
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t">
          <Link
            href="/portal/assessments"
            className="inline-flex items-center text-xs font-medium text-primary hover:underline gap-1"
          >
            <span>View All Assessment History</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* 2. INVOICES & PAYMENTS */}
      <div className="rounded-xl border bg-card p-5 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h3 className="text-sm font-semibold tracking-tight">Outstanding Invoices</h3>
            </div>
            {unpaidInvoices.length > 0 ? (
              <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400 border border-amber-500/20">
                {unpaidInvoices.length} Unpaid
              </span>
            ) : (
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Settled
              </span>
            )}
          </div>

          <div className="mt-3">
            {unpaidInvoices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <CheckCircle2 className="h-7 w-7 text-emerald-500 mb-1.5" />
                <p className="text-xs font-medium">All invoices are settled</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  You have no pending balance or unpaid consultation bills.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {unpaidInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-medium text-xs">
                          INV-{String(inv.invoiceNumber).padStart(5, "0")}
                        </span>
                        <span className="font-bold text-xs text-foreground">
                          {formatPrice(inv.totalAmount)}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Issued on {formatDate(inv.invoiceDate)}
                      </div>
                    </div>

                    <Button asChild size="sm" className="bg-teal-600 hover:bg-teal-700 text-white shrink-0">
                      <Link href={`/portal/invoices/${inv.id}`}>
                        <CreditCard className="h-3 w-3 mr-1" />
                        <span>Pay Now</span>
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t">
          <Link
            href="/portal/invoices"
            className="inline-flex items-center text-xs font-medium text-primary hover:underline gap-1"
          >
            <span>View Complete Billing Ledger</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
