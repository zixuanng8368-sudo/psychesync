"use client";

import { useEffect, useState, useTransition } from "react";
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
import {
  Plus,
  Trash2,
  Calendar,
  Receipt,
  Percent,
  Clock,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { UnbilledAppointmentItem, CustomLineItemInput } from "@/type/billing";
import { formatDate } from "@/util/formatter";

interface CreateInvoiceDialogProps {
  clientId: string;
  clientName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function CreateInvoiceDialog({
  clientId,
  clientName,
  open,
  onOpenChange,
  onSuccess,
}: Readonly<CreateInvoiceDialogProps>) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [loadingAppts, setLoadingAppts] = useState(false);
  const [unbilledAppts, setUnbilledAppts] = useState<UnbilledAppointmentItem[]>([]);
  const [selectedApptIds, setSelectedApptIds] = useState<string[]>([]);

  const [customItems, setCustomItems] = useState<CustomLineItemInput[]>([]);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [invoiceDate, setInvoiceDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );

  // Fetch unbilled appointments when dialog opens
  useEffect(() => {
    if (!open) return;

    let isMounted = true;
    async function loadUnbilled() {
      setLoadingAppts(true);
      try {
        const res = await fetch(`/api/invoices?clientId=${clientId}`);
        const json = await res.json();
        if (isMounted && json.success && Array.isArray(json.data)) {
          setUnbilledAppts(json.data);
          // Default: select all available unbilled sessions
          setSelectedApptIds(json.data.map((a: UnbilledAppointmentItem) => a.id));
        }
      } catch (err) {
        console.error("Failed to load unbilled appointments:", err);
      } finally {
        if (isMounted) setLoadingAppts(false);
      }
    }

    loadUnbilled();
    return () => {
      isMounted = false;
    };
  }, [open, clientId]);

  const toggleAppointment = (id: string) => {
    setSelectedApptIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const addCustomItem = () => {
    setCustomItems((prev) => [
      ...prev,
      { description: "", quantity: 1, unit_price: 0 },
    ]);
  };

  const updateCustomItem = (
    index: number,
    field: keyof CustomLineItemInput,
    value: string | number
  ) => {
    setCustomItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const removeCustomItem = (index: number) => {
    setCustomItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Calculations
  const apptsSubtotal = selectedApptIds.reduce((sum, id) => {
    const appt = unbilledAppts.find((a) => a.id === id);
    return sum + (Number(appt?.service?.price) || 0);
  }, 0);

  const customSubtotal = customItems.reduce((sum, item) => {
    const qty = Number(item.quantity) || 1;
    const price = Number(item.unit_price) || 0;
    return sum + qty * price;
  }, 0);

  const subtotal = Number((apptsSubtotal + customSubtotal).toFixed(2));
  const discountAmount = Number(
    ((subtotal * Math.min(100, Math.max(0, discountPercent))) / 100).toFixed(2)
  );
  const totalAmount = Number((subtotal - discountAmount).toFixed(2));

  const handleSubmit = () => {
    if (selectedApptIds.length === 0 && customItems.length === 0) {
      toast.error("Please select at least one consultation session or add a custom item.");
      return;
    }

    // Validate custom items
    for (const item of customItems) {
      if (!item.description.trim()) {
        toast.error("All custom line items must have a description.");
        return;
      }
      if (item.unit_price < 0) {
        toast.error("Unit prices cannot be negative.");
        return;
      }
    }

    startTransition(async () => {
      try {
        const res = await fetch("/api/invoices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clientId,
            appointmentIds: selectedApptIds,
            customItems: customItems.map((c) => ({
              description: c.description.trim(),
              quantity: Number(c.quantity) || 1,
              unit_price: Number(c.unit_price) || 0,
            })),
            discountPercentage: Number(discountPercent) || 0,
            invoiceDate,
          }),
        });

        const json = await res.json();
        if (!res.ok || !json.success) {
          toast.error(json.error || "Failed to create invoice.");
          return;
        }

        toast.success(`Invoice #${json.data.invoiceNumber} created and issued.`);
        onOpenChange(false);
        router.refresh();
        if (onSuccess) onSuccess();
      } catch (err) {
        console.error("Error creating invoice:", err);
        toast.error("An unexpected error occurred.");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">Issue New Invoice</DialogTitle>
              <DialogDescription className="text-xs">
                Create a bill for {clientName}. Select unbilled sessions or add custom services.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-2">
          {/* Invoice Date */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="invoiceDate" className="text-xs font-semibold">
                Invoice Date
              </label>
              <Input
                id="invoiceDate"
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Payment Terms</label>
              <div className="mt-1 h-9 px-3 rounded-md border bg-muted/30 flex items-center text-xs text-muted-foreground font-medium">
                Due upon receipt (Single settlement)
              </div>
            </div>
          </div>

          {/* 1. Unbilled Consultations Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                <span>Unbilled Consultations ({selectedApptIds.length}/{unbilledAppts.length})</span>
              </label>
            </div>

            {loadingAppts ? (
              <div className="p-6 text-center text-xs text-muted-foreground flex items-center justify-center gap-2 border rounded-lg border-dashed">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>Checking unbilled appointments...</span>
              </div>
            ) : unbilledAppts.length === 0 ? (
              <div className="p-5 text-center text-xs text-muted-foreground border border-dashed rounded-lg bg-muted/20">
                No unbilled appointments pending for this client. You can still add custom services below.
              </div>
            ) : (
              <div className="border rounded-lg divide-y divide-border overflow-hidden bg-card">
                {unbilledAppts.map((appt) => {
                  const isChecked = selectedApptIds.includes(appt.id);
                  const price = Number(appt.service?.price) || 0;
                  return (
                    <label
                      key={appt.id}
                      className={`flex items-center justify-between p-3.5 hover:bg-muted/30 cursor-pointer transition text-xs ${
                        isChecked ? "bg-primary/5" : ""
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleAppointment(appt.id)}
                          className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                        />
                        <div>
                          <div className="font-semibold text-foreground">
                            {appt.service?.service_name ?? "Clinical Consultation"}
                          </div>
                          <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                            <span>{formatDate(appt.appointment_date)}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {appt.start_time.slice(0, 5)} - {appt.end_time.slice(0, 5)}
                            </span>
                            <span>•</span>
                            <span>{appt.service_mode?.service_method ?? "In-Person"}</span>
                          </div>
                        </div>
                      </div>
                      <div className="font-mono font-bold text-foreground">
                        MYR {price.toFixed(2)}
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Custom Line Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Plus className="h-3.5 w-3.5 text-primary" />
                <span>Custom Line Items & Materials</span>
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addCustomItem}
                className="h-7 text-xs gap-1"
              >
                <Plus className="h-3 w-3" /> Add Item
              </Button>
            </div>

            {customItems.length === 0 ? (
              <div className="p-3 text-center text-[11px] text-muted-foreground border border-dashed rounded-lg">
                No custom line items added. Click &quot;Add Item&quot; for psychoeducational materials, testing fees, etc.
              </div>
            ) : (
              <div className="space-y-2">
                {customItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center p-2 rounded-lg border bg-muted/10 text-xs"
                  >
                    <div className="col-span-6">
                      <Input
                        placeholder="Description (e.g. Workbook, Assessment fee)"
                        value={item.description}
                        onChange={(e) =>
                          updateCustomItem(idx, "description", e.target.value)
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        min={1}
                        placeholder="Qty"
                        value={item.quantity}
                        onChange={(e) =>
                          updateCustomItem(idx, "quantity", parseInt(e.target.value) || 1)
                        }
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="col-span-3">
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="Price (MYR)"
                        value={item.unit_price}
                        onChange={(e) =>
                          updateCustomItem(
                            idx,
                            "unit_price",
                            parseFloat(e.target.value) || 0
                          )
                        }
                        className="h-8 text-xs font-mono"
                      />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeCustomItem(idx)}
                        className="h-7 w-7 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Discount Percentage & Financial Summary */}
          <div className="rounded-xl border p-4 bg-muted/20 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <label htmlFor="discount" className="font-semibold flex items-center gap-1.5">
                <Percent className="h-3.5 w-3.5 text-primary" />
                <span>Percentage Discount (%)</span>
              </label>
              <div className="w-24">
                <Input
                  id="discount"
                  type="number"
                  min={0}
                  max={100}
                  value={discountPercent}
                  onChange={(e) =>
                    setDiscountPercent(
                      Math.min(100, Math.max(0, parseFloat(e.target.value) || 0))
                    )
                  }
                  className="h-8 text-xs text-right font-mono"
                />
              </div>
            </div>

            <div className="border-t border-border pt-3 space-y-1.5">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal:</span>
                <span className="font-mono">MYR {subtotal.toFixed(2)}</span>
              </div>
              {discountPercent > 0 && (
                <div className="flex justify-between text-destructive">
                  <span>Discount ({discountPercent}%):</span>
                  <span className="font-mono">- MYR {discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>SST / Tax (Healthcare Exempt):</span>
                <span className="font-mono">MYR 0.00</span>
              </div>
              <div className="flex justify-between text-base font-bold text-foreground pt-1 border-t border-border">
                <span>Total Amount Due:</span>
                <span className="font-mono text-primary">
                  MYR {totalAmount.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isPending || totalAmount <= 0}
            className="gap-2"
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Issue Invoice
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
