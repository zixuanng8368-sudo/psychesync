"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CreditCard, Banknote, Building2, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { formatInvoiceNumber, InvoiceRecord } from "@/type/billing";

interface RecordPaymentDialogProps {
  invoice: InvoiceRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function RecordPaymentDialog({
  invoice,
  open,
  onOpenChange,
  onSuccess,
}: Readonly<RecordPaymentDialogProps>) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [method, setMethod] = useState<"CASH" | "ONLINE_BANKING" | "CARD">("CASH");
  const [reference, setReference] = useState("");

  if (!invoice) return null;

  const formattedInvoiceNum = formatInvoiceNumber(
    invoice.invoice_number,
    invoice.invoice_date
  );

  const handleSubmit = () => {
    if (!reference.trim()) {
      toast.error("Please enter a transaction reference, receipt number, or note.");
      return;
    }

    startTransition(async () => {
      try {
        // Direct client mutation without server route handler or admin privilege
        const response = await fetch("/api/payments/record-offline", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            invoiceId: invoice.id,
            paymentMethod: method,
            amountPaid: invoice.total_amount,
            transactionReference: reference.trim(),
          }),
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          toast.error(result.error || "Failed to record payment.");
          return;
        }

        toast.success(`Payment recorded in full for ${formattedInvoiceNum}.`);
        onOpenChange(false);
        router.refresh();
        if (onSuccess) onSuccess();
      } catch (err) {
        console.error("Error recording payment:", err);
        toast.error("An unexpected error occurred.");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-6">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                Record In-Clinic Payment
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Log offline cash or terminal settlement for {formattedInvoiceNum}.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Amount Due Display */}
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Total Settleable
            </span>
            <span className="text-2xl font-extrabold text-foreground">
              MYR {invoice.total_amount.toFixed(2)}
            </span>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold">Payment Channel</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMethod("CASH")}
                className={`p-3 rounded-lg border text-center transition flex flex-col items-center gap-1.5 text-xs ${
                  method === "CASH"
                    ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                    : "border-border hover:bg-muted/40 text-muted-foreground"
                }`}
              >
                <Banknote className="h-4 w-4" />
                <span>Cash</span>
              </button>

              <button
                type="button"
                onClick={() => setMethod("CARD")}
                className={`p-3 rounded-lg border text-center transition flex flex-col items-center gap-1.5 text-xs ${
                  method === "CARD"
                    ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                    : "border-border hover:bg-muted/40 text-muted-foreground"
                }`}
              >
                <CreditCard className="h-4 w-4" />
                <span>Card Terminal</span>
              </button>

              <button
                type="button"
                onClick={() => setMethod("ONLINE_BANKING")}
                className={`p-3 rounded-lg border text-center transition flex flex-col items-center gap-1.5 text-xs ${
                  method === "ONLINE_BANKING"
                    ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                    : "border-border hover:bg-muted/40 text-muted-foreground"
                }`}
              >
                <Building2 className="h-4 w-4" />
                <span>Direct Transfer</span>
              </button>
            </div>
          </div>

          {/* Reference Input */}
          <div className="space-y-1.5">
            <label htmlFor="reference" className="text-xs font-semibold">
              Reference / Receipt Note
            </label>
            <Input
              id="reference"
              placeholder={
                method === "CASH"
                  ? "e.g. Front desk cash receipt #004"
                  : method === "CARD"
                  ? "e.g. Card approval code 839210"
                  : "e.g. DuitNow reference #99283"
              }
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="h-9 text-xs"
            />
            <p className="text-[11px] text-muted-foreground">
              This note is saved permanently in financial audit records and printed receipts.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className="text-xs h-9"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isPending || !reference.trim()}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-9"
          >
            {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Confirm Settlement</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
