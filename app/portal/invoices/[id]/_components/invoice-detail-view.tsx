"use client";

import { useState, useRef } from "react";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  Download,
  Printer,
  Loader2,
  ExternalLink,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatInvoiceNumber, InvoiceRecord } from "@/type/billing";
import { toast } from "sonner";

interface InvoiceDetailViewProps {
  invoice: InvoiceRecord;
  userRole: "CLIENT" | "PRACTITIONER" | "ADMIN";
}

export function InvoiceDetailView({
  invoice,
  userRole,
}: Readonly<InvoiceDetailViewProps>) {
  const [paying, setPaying] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const formattedNum = formatInvoiceNumber(
    invoice.invoice_number,
    invoice.invoice_date
  );

  const isPaid = invoice.invoice_status === "PAID";
  const isUnpaid =
    invoice.invoice_status === "ISSUED" || invoice.invoice_status === "DRAFT";

  const pdfUrl = `/api/invoices/${invoice.id}/download-pdf`;

  const handlePayOnline = async () => {
    setPaying(true);
    try {
      const res = await fetch("/api/payments/toyyibpay/create-bill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: invoice.id }),
      });

      const json = await res.json();
      if (!res.ok || !json.success || !json.checkoutUrl) {
        toast.error(json.error || "Unable to launch ToyyibPay checkout.");
        setPaying(false);
        return;
      }

      toast.info("Redirecting to ToyyibPay secure gateway...");
      window.location.href = json.checkoutUrl;
    } catch (err) {
      console.error("Error creating ToyyibPay bill:", err);
      toast.error("Failed to connect to gateway.");
      setPaying(false);
    }
  };

  const handlePrint = () => {
    if (iframeRef.current?.contentWindow) {
      try {
        iframeRef.current.contentWindow.focus();
        iframeRef.current.contentWindow.print();
        return;
      } catch {
        // Cross-origin or sandbox fallback
      }
    }
    window.open(pdfUrl, "_blank");
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Top Action & Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <span className="text-xl font-extrabold text-foreground">
            {formattedNum}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-0.5 text-xs font-semibold border ${
              isPaid
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
            }`}
          >
            {isPaid ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <Clock className="h-3.5 w-3.5" />
            )}
            {invoice.invoice_status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Open in New Window */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            asChild
            className="gap-1.5 text-xs h-9 hidden md:inline-flex"
          >
            <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" />
              <span>Full View</span>
            </a>
          </Button>

          {/* Print Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="gap-1.5 text-xs h-9"
          >
            <Printer className="h-4 w-4" />
            <span>Print</span>
          </Button>

          {/* Download Official PDF */}
          <Button
            variant="outline"
            size="sm"
            asChild
            className="gap-1.5 text-xs h-9"
          >
            <a href={`${pdfUrl}?download=1`} download>
              <Download className="h-4 w-4" />
              <span>Download PDF</span>
            </a>
          </Button>

          {/* Pay Online Button (Unpaid) */}
          {isUnpaid && (
            <Button
              size="sm"
              disabled={paying}
              onClick={handlePayOnline}
              className="gap-2 text-xs h-9 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {paying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              <span>Pay Now</span>
            </Button>
          )}
        </div>
      </div>

      {/* Embedded Official PDF Document View */}
      <div className="relative w-full rounded-2xl border border-border bg-card shadow-sm overflow-hidden flex flex-col items-center">
        {pdfLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-card/80 backdrop-blur-xs z-10 space-y-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-xs text-muted-foreground font-medium">
              Loading official clinical invoice...
            </p>
          </div>
        )}

        <iframe
          ref={iframeRef}
          src={`${pdfUrl}#toolbar=0&navpanes=0`}
          title={`Invoice ${formattedNum}`}
          className="w-full h-[900px] border-none bg-white"
          onLoad={() => setPdfLoading(false)}
        />

        {/* Fallback bar for mobile or devices without embedded PDF support */}
        <div className="w-full bg-muted/40 border-t border-border px-4 py-3 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <span>
              Official verified electronic document generated by PsycheSync.
            </span>
          </div>
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary hover:underline flex items-center gap-1"
          >
            <span>Having display issues? Open in full window</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
