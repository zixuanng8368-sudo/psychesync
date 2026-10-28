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
  Lock,
  Sparkles,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { UnbilledAppointmentItem, CustomLineItemInput } from "@/type/billing";
import { formatDate } from "@/util/formatter";

interface ClinicServiceOption {
  id: string;
  service_name: string;
  service_code: string;
  price: number;
}

interface ExtendedLineItemInput extends CustomLineItemInput {
  serviceId?: string | null;
  isService?: boolean;
}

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

  const [loadingData, setLoadingData] = useState(false);
  const [unbilledAppts, setUnbilledAppts] = useState<UnbilledAppointmentItem[]>([]);
  const [availableServices, setAvailableServices] = useState<ClinicServiceOption[]>([]);
  const [selectedApptIds, setSelectedApptIds] = useState<string[]>([]);

  const [customItems, setCustomItems] = useState<ExtendedLineItemInput[]>([]);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [invoiceDate, setInvoiceDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );

  // Fetch unbilled appointments and clinic services when dialog opens
  useEffect(() => {
    if (!open) return;

    let isMounted = true;
    async function loadData() {
      setLoadingData(true);
      try {
        const res = await fetch(`/api/invoices?clientId=${clientId}`);
        const json = await res.json();
        if (isMounted && json.success) {
          if (Array.isArray(json.data)) {
            setUnbilledAppts(json.data);
            // Default: select all available unbilled sessions
            setSelectedApptIds(json.data.map((a: UnbilledAppointmentItem) => a.id));
          }
          if (Array.isArray(json.services)) {
            setAvailableServices(json.services);
          }
        }
      } catch (err) {
        console.error("Failed to load invoice initial data:", err);
      } finally {
        if (isMounted) setLoadingData(false);
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [open, clientId]);

  const toggleAppointment = (id: string) => {
    setSelectedApptIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Add an official clinic service
  const addServiceItem = (serviceId?: string) => {
    const selected = availableServices.find((s) => s.id === serviceId) || availableServices[0];
    if (selected) {
      setCustomItems((prev) => [
        ...prev,
        {
          serviceId: selected.id,
          description: selected.service_name,
          quantity: 1,
          unit_price: Number(selected.price) || 0,
          isService: true,
        },
      ]);
    } else {
      addCustomItem();
    }
  };

  // Add a general custom line item / material
  const addCustomItem = () => {
    setCustomItems((prev) => [
      ...prev,
      {
        serviceId: null,
        description: "",
        quantity: 1,
        unit_price: 0,
        isService: false,
      },
    ]);
  };

  // Switch an item between a service or custom item
  const handleItemServiceChange = (index: number, value: string) => {
    setCustomItems((prev) => {
      const copy = [...prev];
      if (value === "custom") {
        copy[index] = {
          ...copy[index],
          serviceId: null,
          isService: false,
        };
      } else {
        const srv = availableServices.find((s) => s.id === value);
        if (srv) {
          copy[index] = {
            ...copy[index],
            serviceId: srv.id,
            description: srv.service_name,
            unit_price: Number(srv.price) || 0,
            isService: true,
          };
        }
      }
      return copy;
    });
  };

  const updateCustomItem = (
    index: number,
    field: keyof ExtendedLineItemInput,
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
      toast.error("Please select at least one consultation session or add a service/item.");
      return;
    }

    // Validate line items
    for (const item of customItems) {
      if (!item.description.trim()) {
        toast.error("All line items must have a service name or description.");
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
      <DialogContent className="sm:max-w-4xl w-[95vw] max-h-[88vh] overflow-y-auto p-6 sm:p-8">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <Receipt className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">Issue New Invoice</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Create a formal bill for <span className="font-semibold text-foreground">{clientName}</span>. Select unbilled sessions or add clinic services.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-3">
          {/* Invoice Date & Payment Terms */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="invoiceDate" className="text-xs font-semibold text-foreground">
                Invoice Date
              </label>
              <Input
                id="invoiceDate"
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="mt-1.5 h-9 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-foreground">Payment Terms</label>
              <div className="mt-1.5 h-9 px-3 rounded-md border border-border bg-muted/30 flex items-center text-xs text-muted-foreground font-medium">
                Due upon receipt (Single full settlement)
              </div>
            </div>
          </div>

          {/* 1. Unbilled Consultations Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                <span>Unbilled Consultations ({selectedApptIds.length}/{unbilledAppts.length})</span>
              </label>
              {unbilledAppts.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (selectedApptIds.length === unbilledAppts.length) {
                      setSelectedApptIds([]);
                    } else {
                      setSelectedApptIds(unbilledAppts.map((a) => a.id));
                    }
                  }}
                  className="text-xs text-primary hover:underline font-medium"
                >
                  {selectedApptIds.length === unbilledAppts.length ? "Deselect All" : "Select All"}
                </button>
              )}
            </div>

            {loadingData ? (
              <div className="p-8 text-center text-xs text-muted-foreground flex items-center justify-center gap-2 border rounded-xl border-dashed">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>Checking unbilled appointments...</span>
              </div>
            ) : unbilledAppts.length === 0 ? (
              <div className="p-5 text-center text-xs text-muted-foreground border border-dashed rounded-xl bg-muted/20">
                No unbilled appointments pending for this client. You can add clinic services or custom line items below.
              </div>
            ) : (
              <div className="border border-border rounded-xl divide-y divide-border overflow-hidden bg-card">
                {unbilledAppts.map((appt) => {
                  const isChecked = selectedApptIds.includes(appt.id);
                  const price = Number(appt.service?.price) || 0;
                  return (
                    <label
                      key={appt.id}
                      className={`flex items-center justify-between p-4 hover:bg-muted/30 cursor-pointer transition text-xs gap-4 ${
                        isChecked ? "bg-primary/5" : ""
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleAppointment(appt.id)}
                          className="h-4 w-4 rounded border-border text-primary focus:ring-primary shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-foreground text-sm truncate">
                            {appt.service?.service_name ?? "Clinical Consultation"}
                          </div>
                          <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-2 mt-1">
                            <span>{formatDate(appt.appointment_date)}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {appt.start_time.slice(0, 5)} - {appt.end_time.slice(0, 5)}
                            </span>
                            <span>•</span>
                            <span className="px-2 py-0.5 rounded-full bg-muted font-medium text-[11px]">
                              {appt.service_mode?.service_method ?? "In-Person"}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="font-semibold text-foreground text-sm">
                          MYR {price.toFixed(2)}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Additional Services & Custom Line Items */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Plus className="h-3.5 w-3.5 text-primary" />
                  <span>Additional Services & Custom Line Items</span>
                </label>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Add another clinical service or billable materials/fees.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {availableServices.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addServiceItem()}
                    className="h-8 text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Service</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addCustomItem}
                  className="h-8 text-xs gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Custom Item</span>
                </Button>
              </div>
            </div>

            {customItems.length === 0 ? (
              <div className="p-4 text-center text-xs text-muted-foreground border border-dashed rounded-xl bg-muted/10">
                No additional services or items added. Click &quot;Add Service&quot; or &quot;Custom Item&quot; to include more consultations or fees.
              </div>
            ) : (
              <div className="space-y-2.5">
                {customItems.map((item, idx) => {
                  const lineTotal = (Number(item.quantity) || 1) * (Number(item.unit_price) || 0);

                  return (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-border bg-card shadow-2xs space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                        {/* Service / Item Type Selector */}
                        <div className="sm:col-span-5">
                          <label className="text-[11px] font-medium text-muted-foreground block mb-1">
                            Service / Item Type
                          </label>
                          <select
                            className="w-full h-8 px-2.5 rounded-md border border-input bg-background text-xs text-foreground focus:outline-hidden focus:ring-1 focus:ring-ring"
                            value={item.serviceId || "custom"}
                            onChange={(e) => handleItemServiceChange(idx, e.target.value)}
                          >
                            <option value="custom">-- Custom Item / Fee / Material --</option>
                            {availableServices.length > 0 && (
                              <optgroup label="Official Clinic Services">
                                {availableServices.map((srv) => (
                                  <option key={srv.id} value={srv.id}>
                                    {srv.service_name} (MYR {Number(srv.price).toFixed(2)})
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </select>
                        </div>

                        {/* Description */}
                        <div className="sm:col-span-3">
                          <label className="text-[11px] font-medium text-muted-foreground block mb-1">
                            Description
                          </label>
                          <Input
                            placeholder="Description"
                            value={item.description}
                            onChange={(e) =>
                              updateCustomItem(idx, "description", e.target.value)
                            }
                            className="h-8 text-xs"
                          />
                        </div>

                        {/* Qty */}
                        <div className="sm:col-span-1">
                          <label className="text-[11px] font-medium text-muted-foreground block mb-1">
                            Qty
                          </label>
                          <Input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) =>
                              updateCustomItem(idx, "quantity", parseInt(e.target.value) || 1)
                            }
                            className="h-8 text-xs text-center"
                          />
                        </div>

                        {/* Unit Price (Locked for services to prevent modification) */}
                        <div className="sm:col-span-2">
                          <label className="text-[11px] font-medium text-muted-foreground flex items-center justify-between mb-1">
                            <span>Price (MYR)</span>
                            {item.isService && (
                              <span className="text-[10px] text-primary flex items-center gap-0.5">
                                <Lock className="h-2.5 w-2.5" /> Locked
                              </span>
                            )}
                          </label>
                          <div className="relative">
                            <Input
                              type="number"
                              min={0}
                              step="0.01"
                              readOnly={item.isService}
                              value={item.unit_price}
                              onChange={(e) =>
                                !item.isService &&
                                updateCustomItem(
                                  idx,
                                  "unit_price",
                                  parseFloat(e.target.value) || 0
                                )
                              }
                              className={`h-8 text-xs ${
                                item.isService
                                  ? "bg-muted/50 cursor-not-allowed text-foreground font-medium"
                                  : ""
                              }`}
                            />
                          </div>
                        </div>

                        {/* Delete Button */}
                        <div className="sm:col-span-1 flex justify-end items-end pt-5 sm:pt-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeCustomItem(idx)}
                            className="h-8 w-8 text-destructive hover:bg-destructive/10"
                            title="Remove item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Line Item Total Notice */}
                      <div className="flex items-center justify-between pt-1 border-t border-border/50 text-[11px] text-muted-foreground">
                        <span>
                          {item.isService ? (
                            <span className="flex items-center gap-1 text-primary">
                              <Info className="h-3 w-3" /> Catalog service price locked
                            </span>
                          ) : (
                            "Ad-hoc custom line item"
                          )}
                        </span>
                        <span className="font-semibold text-foreground">
                          Line Total: MYR {lineTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. Discount Percentage & Financial Summary */}
          <div className="rounded-xl border border-border p-5 bg-muted/20 space-y-4 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label htmlFor="discount" className="font-semibold flex items-center gap-1.5 text-foreground text-sm">

                <span>Percentage Discount (%)</span>
              </label>
              <div className="w-full sm:w-28">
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
                  className="h-8 text-xs text-right font-medium"
                />
              </div>
            </div>

            <div className="border-t border-border pt-3 space-y-2">
              <div className="flex justify-between text-muted-foreground text-xs">
                <span>Subtotal:</span>
                <span className="font-medium text-foreground">MYR {subtotal.toFixed(2)}</span>
              </div>
              {discountPercent > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 text-xs">
                  <span>Discount ({discountPercent}%):</span>
                  <span className="font-medium">- MYR {discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground text-xs">
                <span>SST / Tax (Healthcare Exempt):</span>
                <span className="font-medium text-foreground">MYR 0.00</span>
              </div>
              <div className="flex justify-between text-sm sm:text-base font-bold text-foreground border-t border-border pt-2.5">
                <span>Total Amount Due:</span>
                <span className="text-primary">
                  MYR {totalAmount.toFixed(2)}
                </span>
              </div>
            </div>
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
            disabled={
              isPending ||
              (selectedApptIds.length === 0 && customItems.length === 0)
            }
            className="gap-2 text-xs h-9"
          >
            {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Issue Invoice</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
