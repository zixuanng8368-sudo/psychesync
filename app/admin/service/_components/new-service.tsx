"use client";

import { useEffect, useState } from "react";
import { Plus, Search, Check } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { createClient } from "@/lib/supabase/client";
import { ServiceMethod } from "@/type/service";

// ==========================================
// 1. Zod Validation Schema
// ==========================================
const schema = z.object({
  serviceName: z
    .string()
    .min(3, "Service name must be at least 3 characters.")
    .trim(),
  serviceCode: z
    .string()
    .min(2, "Service code must be at least 2 characters.")
    .trim()
    .toUpperCase(),
  description: z.string().trim(),
  duration: z
    .number()
    .min(1, "Duration must be at least 1 minute.")
    .int("Duration must be a whole number."),
  isActive: z.boolean(),
  bufferBeforeMinute: z
    .number()
    .min(0, "Buffer cannot be negative.")
    .int("Buffer must be a whole number."),
  bufferAfterMinute: z
    .number()
    .min(0, "Buffer cannot be negative.")
    .int("Buffer must be a whole number."),
  price: z
    .number()
    .min(0, "Price cannot be negative."),
});

type FormValues = z.infer<typeof schema>;

interface Practitioner {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
}

function getPractitionerName(p: Practitioner) {
  return [p.first_name, p.middle_name, p.last_name].filter(Boolean).join(" ");
}

// ==========================================
// 2. Main Component
// ==========================================
export default function NewServiceButton() {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [practitioners, setPractitioners] = useState<Practitioner[]>([]);
  const [selectedPractitioners, setSelectedPractitioners] = useState<string[]>(
    [],
  );
  const [practitionerSearch, setPractitionerSearch] = useState("");
  const [loadingPractitioners, setLoadingPractitioners] = useState(false);

  const [selectedModes, setSelectedModes] = useState<ServiceMethod[]>([
    "PHYSICAL",
    "ONLINE",
  ]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      serviceName: "",
      serviceCode: "",
      description: "",
      duration: 60,
      isActive: true,
      bufferBeforeMinute: 10,
      bufferAfterMinute: 10,
      price: 100,
    },
  });

  // Load active practitioners on dialog open
  useEffect(() => {
    if (!open) return;

    async function loadPractitioners() {
      setLoadingPractitioners(true);
      const supabase = createClient();

      const { data, error } = await supabase
        .from("user_profile")
        .select("id, first_name, middle_name, last_name")
        .eq("role", "PRACTITIONER")
        .order("first_name", { ascending: true });

      if (error) {
        toast.error(`Failed to load practitioners: ${error.message}`);
        setLoadingPractitioners(false);
        return;
      }

      setPractitioners(data ?? []);
      setLoadingPractitioners(false);
    }

    loadPractitioners();
  }, [open]);

  function handleOpenChange(value: boolean) {
    setOpen(value);
    if (!value) {
      setPractitionerSearch("");
      setSelectedModes(["PHYSICAL", "ONLINE"]);
      setSelectedPractitioners([]);
      form.reset();
    }
  }

  function toggleMode(mode: ServiceMethod) {
    setSelectedModes((curr) =>
      curr.includes(mode) ? curr.filter((m) => m !== mode) : [...curr, mode],
    );
  }

  function togglePractitioner(id: string) {
    setSelectedPractitioners((curr) =>
      curr.includes(id) ? curr.filter((item) => item !== id) : [...curr, id],
    );
  }

  // Handle Form Submission via Server Action
  async function onSubmit(values: FormValues) {
    if (selectedModes.length === 0) {
      toast.error("Please select at least one service mode.");
      return;
    }

    if (selectedPractitioners.length === 0) {
      toast.error("Please assign at least one practitioner.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/admin/service", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceName: values.serviceName,
          serviceCode: values.serviceCode,
          description: values.description,
          duration: values.duration,
          isActive: values.isActive,
          bufferBeforeMinute: values.bufferBeforeMinute,
          bufferAfterMinute: values.bufferAfterMinute,
          price: values.price,
          serviceModes: selectedModes,
          practitionerIds: selectedPractitioners,
        }),
      });
      const res = await response.json();

      if (!res.success) {
        toast.error(res.error || "Failed to create service.");
        return;
      }

      toast.success(res.message || "Service created successfully.");
      handleOpenChange(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "An unexpected error occurred.",
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredPractitioners = practitioners.filter((p) =>
    getPractitionerName(p)
      .toLowerCase()
      .includes(practitionerSearch.toLowerCase().trim()),
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          New Service
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create Service</DialogTitle>
          <DialogDescription>
            Add a counselling service and configure availability, modes, and
            providers.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6"
          noValidate
        >
          <div className="max-h-[65vh] space-y-6 overflow-y-auto px-1 py-2">
            {/* Basic Information */}
            <section className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold">Basic Information</h3>
                <p className="text-xs text-muted-foreground">
                  Core details for this service.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="serviceName"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor="newServiceName"
                        className="block text-sm font-medium"
                      >
                        Service Name <span className="text-destructive">*</span>
                      </label>
                      <Input
                        {...field}
                        id="newServiceName"
                        disabled={loading}
                        placeholder="Individual Counselling"
                      />
                      {fieldState.error && (
                        <p className="text-xs text-destructive">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />

                <Controller
                  name="serviceCode"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor="newServiceCode"
                        className="block text-sm font-medium"
                      >
                        Service Code <span className="text-destructive">*</span>
                      </label>
                      <Input
                        {...field}
                        id="newServiceCode"
                        disabled={loading}
                        placeholder="SRV001"
                      />
                      {fieldState.error && (
                        <p className="text-xs text-destructive">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />
              </div>

              <Controller
                name="description"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor="newDescription"
                      className="block text-sm font-medium"
                    >
                      Description
                    </label>
                    <Textarea
                      {...field}
                      id="newDescription"
                      rows={3}
                      disabled={loading}
                      placeholder="Describe what clients can expect from this service..."
                    />
                    {fieldState.error && (
                      <p className="text-xs text-destructive">
                        {fieldState.error.message}
                      </p>
                    )}
                  </div>
                )}
              />
            </section>

            {/* Service Settings */}
            <section className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold">Service Settings</h3>
                <p className="text-xs text-muted-foreground">
                  Configure session timing and pricing.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="duration"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor="newDuration"
                        className="block text-sm font-medium"
                      >
                        Duration (Minutes){" "}
                        <span className="text-destructive">*</span>
                      </label>
                      <Input
                        id="newDuration"
                        type="number"
                        min="1"
                        step="1"
                        disabled={loading}
                        value={field.value || ""}
                        onChange={(e) =>
                          field.onChange(Number(e.target.value) || 0)
                        }
                      />
                      {fieldState.error && (
                        <p className="text-xs text-destructive">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />

                <Controller
                  name="price"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor="newPrice"
                        className="block text-sm font-medium"
                      >
                        Price (RM) <span className="text-destructive">*</span>
                      </label>
                      <Input
                        id="newPrice"
                        type="number"
                        step="0.01"
                        min="0"
                        disabled={loading}
                        value={field.value || ""}
                        onChange={(e) =>
                          field.onChange(Number(e.target.value) || 0)
                        }
                      />
                      {fieldState.error && (
                        <p className="text-xs text-destructive">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />

                <Controller
                  name="bufferBeforeMinute"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor="newBufferBefore"
                        className="block text-sm font-medium"
                      >
                        Buffer Before (Mins)
                      </label>
                      <Input
                        id="newBufferBefore"
                        type="number"
                        min="0"
                        step="1"
                        disabled={loading}
                        value={field.value ?? 0}
                        onChange={(e) =>
                          field.onChange(Number(e.target.value) || 0)
                        }
                      />
                      {fieldState.error && (
                        <p className="text-xs text-destructive">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />

                <Controller
                  name="bufferAfterMinute"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor="newBufferAfter"
                        className="block text-sm font-medium"
                      >
                        Buffer After (Mins)
                      </label>
                      <Input
                        id="newBufferAfter"
                        type="number"
                        min="0"
                        step="1"
                        disabled={loading}
                        value={field.value ?? 0}
                        onChange={(e) =>
                          field.onChange(Number(e.target.value) || 0)
                        }
                      />
                      {fieldState.error && (
                        <p className="text-xs text-destructive">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />
              </div>

              {/* Status Switch */}
              <Controller
                name="isActive"
                control={form.control}
                render={({ field }) => (
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div>
                      <p className="text-sm font-medium">Service Status</p>
                      <p className="text-xs text-muted-foreground">
                        {field.value
                          ? "Available for client booking"
                          : "Hidden from client booking"}
                      </p>
                    </div>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={loading}
                    />
                  </div>
                )}
              />
            </section>

            {/* Modes Section */}
            <section className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold">Service Mode</h3>
                <p className="text-xs text-muted-foreground">
                  Select available consultation methods.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {(["PHYSICAL", "ONLINE"] as ServiceMethod[]).map((mode) => {
                  const active = selectedModes.includes(mode);
                  return (
                    <button
                      key={mode}
                      type="button"
                      disabled={loading}
                      onClick={() => toggleMode(mode)}
                      className={`rounded-lg border p-4 text-left transition ${
                        active
                          ? "border-primary bg-primary/5"
                          : "border-input hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium capitalize text-sm">
                            {mode.toLowerCase()}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {mode === "PHYSICAL"
                              ? "In-person clinic attendance."
                              : "Virtual telehealth session."}
                          </p>
                        </div>
                        {active && <Check className="h-4 w-4 text-primary" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Practitioner Selection */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Practitioners</h3>
                  <p className="text-xs text-muted-foreground">
                    {selectedPractitioners.length} of {practitioners.length}{" "}
                    assigned
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() =>
                      setSelectedPractitioners(practitioners.map((p) => p.id))
                    }
                  >
                    Select all
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => setSelectedPractitioners([])}
                  >
                    Clear
                  </Button>
                </div>
              </div>

              <div className="rounded-lg border">
                <div className="border-b p-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search practitioners..."
                      className="pl-8 text-xs h-9"
                      value={practitionerSearch}
                      onChange={(e) => setPractitionerSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="max-h-48 overflow-y-auto divide-y">
                  {loadingPractitioners ? (
                    <p className="p-4 text-center text-xs text-muted-foreground">
                      Loading practitioners...
                    </p>
                  ) : filteredPractitioners.length === 0 ? (
                    <p className="p-4 text-center text-xs text-muted-foreground">
                      No practitioners found.
                    </p>
                  ) : (
                    filteredPractitioners.map((p) => {
                      const selected = selectedPractitioners.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePractitioner(p.id)}
                          className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-muted/50"
                        >
                          <span className="text-xs font-medium">
                            {getPractitionerName(p)}
                          </span>
                          <div
                            className={`flex h-4 w-4 items-center justify-center rounded border ${
                              selected
                                ? "bg-primary text-primary-foreground"
                                : "border-input"
                            }`}
                          >
                            {selected && <Check className="h-3 w-3" />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </section>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Service"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
