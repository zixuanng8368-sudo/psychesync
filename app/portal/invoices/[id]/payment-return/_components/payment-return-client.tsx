"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Download,
  ArrowRight,
  Receipt,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatInvoiceNumber } from "@/type/billing";

interface PaymentReturnClientProps {
  invoiceId: string;
  statusId?: string;
  billCode?: string;
  transactionId?: string;
  msg?: string;
  initialIsPaid?: boolean;
  initialFormattedNumber?: string | null;
}

export function PaymentReturnClient({
  invoiceId,
  statusId,
  billCode,
  transactionId,
  msg,
  initialIsPaid = false,
  initialFormattedNumber = null,
}: Readonly<PaymentReturnClientProps>) {
  const [loading, setLoading] = useState(!initialIsPaid && Boolean(statusId));
  const [isSuccess, setIsSuccess] = useState(initialIsPaid);
  const [formattedNumber, setFormattedNumber] = useState<string | null>(
    initialFormattedNumber
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(msg || null);

  useEffect(() => {
    // If already confirmed by server SSR, no need to refetch
    if (initialIsPaid) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    async function verify() {
      try {
        const res = await fetch("/api/payments/toyyibpay/verify-return", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            invoiceId,
            billCode,
            statusId,
            transactionId,
          }),
        });

        const json = await res.json();
        if (!isMounted) return;

        if (json.formattedInvoiceNumber) {
          setFormattedNumber(json.formattedInvoiceNumber);
        } else if (json.invoiceNumber) {
          setFormattedNumber(formatInvoiceNumber(json.invoiceNumber));
        }

        if (json.success && json.isPaid) {
          setIsSuccess(true);
        } else {
          setIsSuccess(false);
          setErrorMessage(
            json.message ||
              json.error ||
              msg ||
              "Your payment could not be confirmed or was cancelled by the user."
          );
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        setIsSuccess(false);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred verifying your payment."
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    verify();

    return () => {
      isMounted = false;
    };
  }, [invoiceId, billCode, statusId, transactionId, msg, initialIsPaid]);

  const displayInvoice = formattedNumber || "Invoice";

  if (loading) {
    return (
      <div className="w-full max-w-md rounded-2xl border bg-card p-10 text-center shadow-sm space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
        <div className="space-y-1">
          <h2 className="text-base font-bold text-foreground">
            Verifying Transaction...
          </h2>
          <p className="text-xs text-muted-foreground">
            Please wait while we confirm your payment status with ToyyibPay.
          </p>
        </div>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="w-full max-w-lg rounded-2xl border border-emerald-500/20 bg-card p-8 md:p-10 text-center shadow-md space-y-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="h-16 w-16 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-10 w-10" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
            Payment Settled in Full
          </span>
          <h1 className="text-2xl font-black text-foreground tracking-tight">
            Thank You for Your Payment!
          </h1>
          <p className="text-xs text-muted-foreground leading-relaxed max-w-sm mx-auto">
            Your transaction has been confirmed and credited toward{" "}
            <span className="font-semibold text-foreground">{displayInvoice}</span>.
          </p>
        </div>

        {/* Transaction Reference Box */}
        <div className="rounded-xl border bg-muted/30 p-4 text-xs space-y-2 text-left">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Invoice Reference:</span>
            <span className="font-mono font-bold text-foreground">{displayInvoice}</span>
          </div>
          {billCode && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">ToyyibPay Bill Code:</span>
              <span className="font-mono text-foreground">{billCode}</span>
            </div>
          )}
          {transactionId && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Gateway Transaction ID:</span>
              <span className="font-mono text-foreground">{transactionId}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-border pt-1.5">
            <span className="text-muted-foreground">Status:</span>
            <span className="font-semibold text-emerald-600">COMPLETED</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button asChild className="w-full sm:w-auto gap-2 text-xs">
            <a href={`/api/invoices/${invoiceId}/download-pdf?download=1`} download>
              <Download className="h-4 w-4" />
              Download Official Receipt
            </a>
          </Button>

          <Button variant="outline" asChild className="w-full sm:w-auto gap-2 text-xs">
            <Link href={`/portal/invoices/${invoiceId}`}>
              <Receipt className="h-4 w-4" />
              View Invoice Details
            </Link>
          </Button>
        </div>

        <div>
          <Link
            href="/portal/invoices"
            className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition"
          >
            <span>Back to All Invoices</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    );
  }

  // Failed / Cancelled State
  return (
    <div className="w-full max-w-lg rounded-2xl border border-destructive/20 bg-card p-8 md:p-10 text-center shadow-md space-y-6 animate-in fade-in duration-200">
      <div className="h-16 w-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
        <XCircle className="h-10 w-10" />
      </div>

      <div className="space-y-2">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-destructive/10 text-destructive">
          Payment Incomplete
        </span>
        <h1 className="text-2xl font-black text-foreground tracking-tight">
          Payment Was Not Completed
        </h1>
        <p className="text-xs text-muted-foreground leading-relaxed max-w-sm mx-auto">
          {errorMessage ||
            "Your transaction was cancelled or declined. No amount has been deducted from your account."}
        </p>
      </div>

      {/* Reference Box */}
      <div className="rounded-xl border bg-muted/30 p-4 text-xs space-y-2 text-left">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Invoice Reference:</span>
          <span className="font-mono font-bold text-foreground">{displayInvoice}</span>
        </div>
        {billCode && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">ToyyibPay Bill Code:</span>
            <span className="font-mono text-foreground">{billCode}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-border pt-1.5">
          <span className="text-muted-foreground">Status:</span>
          <span className="font-semibold text-destructive">UNSETTLED</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Button asChild className="w-full sm:w-auto gap-2 text-xs">
          <Link href={`/portal/invoices/${invoiceId}`}>
            <RotateCcw className="h-4 w-4" />
            Try Payment Again
          </Link>
        </Button>

        <Button variant="outline" asChild className="w-full sm:w-auto text-xs">
          <Link href="/portal/invoices">Back to Invoices</Link>
        </Button>
      </div>
    </div>
  );
}
