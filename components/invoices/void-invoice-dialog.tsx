"use client";

import { useTransition } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Ban, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatInvoiceNumber } from "@/type/billing";

interface VoidInvoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: string;
  invoiceNumber: number;
  invoiceDate?: string;
  onSuccess?: () => void;
}

export function VoidInvoiceDialog({
  open,
  onOpenChange,
  invoiceId,
  invoiceNumber,
  invoiceDate,
  onSuccess,
}: Readonly<VoidInvoiceDialogProps>) {
  const [isPending, startTransition] = useTransition();
  const formattedNumber = formatInvoiceNumber(invoiceNumber, invoiceDate);

  const handleConfirmVoid = () => {
    if (!invoiceId) return;

    startTransition(async () => {
      try {
        const res = await fetch(`/api/invoices/${invoiceId}/void`, {
          method: "POST",
        });
        const result = await res.json();

        if (!res.ok || !result.success) {
          toast.error(result.error || "Failed to void invoice.");
          return;
        }

        toast.success(`Invoice ${formattedNumber} has been successfully voided.`);
        onOpenChange(false);
        if (onSuccess) onSuccess();
      } catch (err) {
        console.error("Error in handleConfirmVoid:", err);
        toast.error("An unexpected error occurred while voiding invoice.");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(val) => !isPending && onOpenChange(val)}>
      <DialogContent className="sm:max-w-md p-6">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-destructive/10 text-destructive">
              <Ban className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">Void Invoice</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Confirm cancellation of invoice record {formattedNumber}.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 py-2 text-xs">
          <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 space-y-2">
            <div className="flex items-start gap-2 text-destructive font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Permanent Cancellation Warning</span>
            </div>
            <p className="text-muted-foreground text-[11px] leading-relaxed">
              Voiding this invoice will permanently mark it as <strong className="text-foreground">VOID</strong>. Any clinical consultations attached to this invoice will be unlinked and returned to <strong className="text-foreground">UNBILLED</strong> status so they can be reinvoiced in the future.
            </p>
          </div>
          <p className="text-muted-foreground text-[11px]">
            This action cannot be undone. Notifications will be dispatched to both the client and clinical record.
          </p>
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
            variant="destructive"
            onClick={handleConfirmVoid}
            disabled={isPending}
            className="gap-2 text-xs h-9 font-semibold"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Ban className="h-3.5 w-3.5" />
            )}
            <span>Confirm Void</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
