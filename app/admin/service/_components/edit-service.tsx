"use client";

import { useEffect, useState } from "react";
import { Search, Check } from "lucide-react";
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

// ==========================================
// 2. Types
// ==========================================

interface Service {
  id: string;
  service_name: string;
  service_code: string;
  description: string | null;
  duration: number;
  is_active: boolean;
  buffer_before_minute: number;
  buffer_after_minute: number;
  price: number;
}

interface Practitioner {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
}

// ==========================================
// 3. Helper
// ==========================================

function getPractitionerName(p: Practitioner) {
  return [p.first_name, p.middle_name, p.last_name].filter(Boolean).join(" ");
}

// ==========================================
// 4. Props
// ==========================================

interface EditServiceProps {
  service: Service;
}

// ==========================================
// 5. Main Component
// ==========================================

export default function EditService({ service }: Readonly<EditServiceProps>) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [practitioners, setPractitioners] = useState<Practitioner[]>([]);
  const [selectedPractitioners, setSelectedPractitioners] = useState<string[]>(
    [],
  );

  const [practitionerSearch, setPractitionerSearch] = useState("");
  const [loadingPractitioners, setLoadingPractitioners] = useState(false);

  const [selectedModes, setSelectedModes] = useState<ServiceMethod[]>([]);

  // ==========================================
  // Form
  // ==========================================

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      serviceName: service.service_name,
      serviceCode: service.service_code,
      description: service.description ?? "",
      duration: service.duration,
      isActive: service.is_active,
      bufferBeforeMinute: service.buffer_before_minute,
      bufferAfterMinute: service.buffer_after_minute,
      price: service.price,
    },
  });

  // ==========================================
  // Load Existing Service Data
  // ==========================================

  useEffect(() => {
    if (!open) return;

    // Reset form values to current service state
    form.reset({
      serviceName: service.service_name,
      serviceCode: service.service_code,
      description: service.description ?? "",
      duration: service.duration,
      isActive: service.is_active,
      bufferBeforeMinute: service.buffer_before_minute,
      bufferAfterMinute: service.buffer_after_minute,
      price: service.price,
    });

    async function loadServiceData() {
      setLoadingPractitioners(true);
      const supabase = createClient();

      try {
        const [practitionersRes, assignedPractitionersRes, modesRes] =
          await Promise.all([
            supabase
              .from("user_profile")
              .select("id, first_name, middle_name, last_name")
              .eq("role", "PRACTITIONER")
              .order("first_name", { ascending: true }),
            supabase
              .from("practitioner_service")
              .select("practitioner_id")
              .eq("service_id", service.id),
            supabase
              .from("service_mode")
              .select("service_method")
              .eq("service_id", service.id)
              .eq("is_active", true),
          ]);

        if (practitionersRes.error) {
          toast.error(
            `Failed to load practitioners: ${practitionersRes.error.message}`,
          );
        } else {
          setPractitioners(practitionersRes.data ?? []);
        }

        if (assignedPractitionersRes.data) {
          setSelectedPractitioners(
            assignedPractitionersRes.data.map((item) => item.practitioner_id),
          );
        }

        if (modesRes.data) {
          setSelectedModes(
            modesRes.data.map((item) => item.service_method as ServiceMethod),
          );
        }
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to load service configuration.",
        );
      } finally {
        setLoadingPractitioners(false);
      }
    }

    loadServiceData();
  }, [open, service, form]);

  // ==========================================
  // Open / Close Dialog
  // ==========================================

  function handleOpenChange(value: boolean) {
    setOpen(value);
    if (!value) {
      setPractitionerSearch("");
    }
  }

  // ==========================================
  // Toggle Service Mode
  // ==========================================

  function toggleMode(mode: ServiceMethod) {
    setSelectedModes((current) =>
      current.includes(mode)
        ? current.filter((item) => item !== mode)
        : [...current, mode],
    );
  }

  // ==========================================
  // Toggle Practitioner
  // ==========================================

  function togglePractitioner(id: string) {
    setSelectedPractitioners((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  // ==========================================
  // Update Service
  // ==========================================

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
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: service.id,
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
        toast.error(res.error || "Failed to update service.");
        return;
      }

      toast.success(res.message || "Service updated successfully.");
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "An unexpected error occurred.",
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
        <Button variant="outline" size="sm" className="h-8 text-xs">
          Edit
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Service</DialogTitle>
          <DialogDescription>
            Update counselling service settings, availability, modes, and
            practitioners.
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
                        htmlFor="editServiceName"
                        className="block text-sm font-medium"
                      >
                        Service Name <span className="text-destructive">*</span>
                      </label>
                      <Input
                        {...field}
                        id="editServiceName"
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
                        htmlFor="editServiceCode"
                        className="block text-sm font-medium"
                      >
                        Service Code <span className="text-destructive">*</span>
                      </label>
                      <Input
                        {...field}
                        id="editServiceCode"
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
                      htmlFor="editDescription"
                      className="block text-sm font-medium"
                    >
                      Description
                    </label>
                    <Textarea
                      {...field}
                      id="editDescription"
                      rows={3}
                      disabled={loading}
                      placeholder="Describe the service..."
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
                        htmlFor="editDuration"
                        className="block text-sm font-medium"
                      >
                        Duration (Minutes){" "}
                        <span className="text-destructive">*</span>
                      </label>
                      <Input
                        id="editDuration"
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
                        htmlFor="editPrice"
                        className="block text-sm font-medium"
                      >
                        Price (RM) <span className="text-destructive">*</span>
                      </label>
                      <Input
                        id="editPrice"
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
                        htmlFor="editBufferBefore"
                        className="block text-sm font-medium"
                      >
                        Buffer Before (Mins)
                      </label>
                      <Input
                        id="editBufferBefore"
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
                        htmlFor="editBufferAfter"
                        className="block text-sm font-medium"
                      >
                        Buffer After (Mins)
                      </label>
                      <Input
                        id="editBufferAfter"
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

            {/* Service Modes */}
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

            {/* Practitioners */}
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
                    disabled={loadingPractitioners || loading}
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
                    disabled={loadingPractitioners || loading}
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
                      disabled={loadingPractitioners || loading}
                      onChange={(e) => setPractitionerSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="max-h-48 divide-y overflow-y-auto">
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
                          disabled={loading}
                          onClick={() => togglePractitioner(p.id)}
                          className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-50"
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
              {loading ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
