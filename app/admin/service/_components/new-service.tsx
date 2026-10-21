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

// ==========================================
// 1. Zod Validation Schema
// ==========================================
const schema = z.object({
  serviceName: z.string().min(3, "Service name must be at least 3 characters.").trim(),
  serviceCode: z.string().min(2, "Service code is required.").trim(),
  description: z.string().min(1, "Description is required.").trim(),
  duration: z.number("Duration is required.").min(1, "At least 1 min.").int(),
  isActive: z.boolean(),
  bufferBeforeMinute: z.number("Buffer is required.").min(0).int(),
  bufferAfterMinute: z.number("Buffer is required.").min(0).int(),
  price: z.number("Price is required.").min(0),
});

type FormValues = z.infer<typeof schema>;

interface Practitioner {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
}

type ServiceMethod = "PHYSICAL" | "ONLINE";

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
  const [selectedPractitioners, setSelectedPractitioners] = useState<string[]>([]);
  const [practitionerSearch, setPractitionerSearch] = useState("");
  const [loadingPractitioners, setLoadingPractitioners] = useState(false);

  const [selectedModes, setSelectedModes] = useState<ServiceMethod[]>(["PHYSICAL", "ONLINE"]);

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

  // Load practitioners on dialog load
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

      const practitionerData = data ?? [];
      setPractitioners(practitionerData);
      setSelectedPractitioners(practitionerData.map((p) => p.id));
      setLoadingPractitioners(false);
    }

    loadPractitioners();
  }, [open]);

  function handleOpenChange(value: boolean) {
    setOpen(value);
    if (!value) {
      setPractitionerSearch("");
      setSelectedModes(["PHYSICAL", "ONLINE"]);
      form.reset();
    }
  }

  function toggleMode(mode: ServiceMethod) {
    setSelectedModes((curr) =>
      curr.includes(mode) ? curr.filter((m) => m !== mode) : [...curr, mode]
    );
  }

  function togglePractitioner(id: string) {
    setSelectedPractitioners((curr) =>
      curr.includes(id) ? curr.filter((item) => item !== id) : [...curr, id]
    );
  }

  // Handle Form Submission
  async function onSubmit(values: FormValues) {
    if (selectedModes.length === 0) {
      toast.error("Select at least one service mode.");
      return;
    }

    if (selectedPractitioners.length === 0) {
      toast.error("Select at least one practitioner.");
      return;
    }

    setLoading(true);
    const supabase = createClient();

    try {
      // 1. Create main service record
      const { data: service, error: serviceError } = await supabase
        .from("service")
        .insert({
          service_name: values.serviceName,
          service_code: values.serviceCode,
          description: values.description,
          duration: values.duration,
          is_active: values.isActive,
          buffer_before_minute: values.bufferBeforeMinute,
          buffer_after_minute: values.bufferAfterMinute,
          price: values.price,
        })
        .select("id")
        .single();

      if (serviceError) {
        toast.error(
          serviceError.code === "23505"
            ? "Service name or service code already exists."
            : serviceError.message
        );
        setLoading(false);
        return;
      }

      // 2. Insert modes & practitioners in parallel
      const serviceModeData = selectedModes.map((mode) => ({
        service_id: service.id,
        service_method: mode,
        is_active: true,
      }));

      const practitionerServiceData = selectedPractitioners.map((pId) => ({
        practitioner_id: pId,
        service_id: service.id,
      }));

      const [modeRes, practitionerRes] = await Promise.all([
        supabase.from("service_mode").insert(serviceModeData),
        supabase.from("practitioner_service").insert(practitionerServiceData),
      ]);

      if (modeRes.error || practitionerRes.error) {
        // Rollback created service if related relations fail
        await supabase.from("service").delete().eq("id", service.id);
        toast.error("Failed to associate modes or practitioners to service.");
        setLoading(false);
        return;
      }

      toast.success("Service created successfully.");
      handleOpenChange(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  }

  const filteredPractitioners = practitioners.filter((p) =>
    getPractitionerName(p).toLowerCase().includes(practitionerSearch.toLowerCase().trim())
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
            Add a counselling service and configure availability, modes, and providers.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
          <div className="max-h-[65vh] space-y-6 overflow-y-auto px-1 py-2">
            
            {/* Basic Information */}
            <section className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold">Basic Information</h3>
                <p className="text-sm text-muted-foreground">Core details for this service.</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="serviceName"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label htmlFor="serviceName" className="block text-sm font-medium">Service Name</label>
                      <Input {...field} id="serviceName" disabled={loading} placeholder="Individual Counselling" />
                      {fieldState.error && <p className="text-sm text-destructive">{fieldState.error.message}</p>}
                    </div>
                  )}
                />

                <Controller
                  name="serviceCode"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label htmlFor="serviceCode" className="block text-sm font-medium">Service Code</label>
                      <Input {...field} id="serviceCode" disabled={loading} placeholder="SRV001" />
                      {fieldState.error && <p className="text-sm text-destructive">{fieldState.error.message}</p>}
                    </div>
                  )}
                />
              </div>

              <Controller
                name="description"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label htmlFor="description" className="block text-sm font-medium">Description</label>
                    <Textarea {...field} id="description" rows={3} disabled={loading} placeholder="Describe the service..." />
                    {fieldState.error && <p className="text-sm text-destructive">{fieldState.error.message}</p>}
                  </div>
                )}
              />
            </section>

            {/* Service Settings */}
            <section className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold">Service Settings</h3>
                <p className="text-sm text-muted-foreground">Configure timing and pricing.</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="duration"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label htmlFor="duration" className="block text-sm font-medium">Duration (Minutes)</label>
                      <Input
                        {...field}
                        id="duration"
                        type="number"
                        disabled={loading}
                        onChange={(e) => field.onChange(e.target.valueAsNumber)}
                      />
                      {fieldState.error && <p className="text-sm text-destructive">{fieldState.error.message}</p>}
                    </div>
                  )}
                />

                <Controller
                  name="price"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label htmlFor="price" className="block text-sm font-medium">Price (RM)</label>
                      <Input
                        {...field}
                        id="price"
                        type="number"
                        step="0.01"
                        disabled={loading}
                        onChange={(e) => field.onChange(e.target.valueAsNumber)}
                      />
                      {fieldState.error && <p className="text-sm text-destructive">{fieldState.error.message}</p>}
                    </div>
                  )}
                />

                <Controller
                  name="bufferBeforeMinute"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label htmlFor="bufferBefore" className="block text-sm font-medium">Buffer Before (Mins)</label>
                      <Input
                        {...field}
                        id="bufferBefore"
                        type="number"
                        disabled={loading}
                        onChange={(e) => field.onChange(e.target.valueAsNumber)}
                      />
                      {fieldState.error && <p className="text-sm text-destructive">{fieldState.error.message}</p>}
                    </div>
                  )}
                />

                <Controller
                  name="bufferAfterMinute"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label htmlFor="bufferAfter" className="block text-sm font-medium">Buffer After (Mins)</label>
                      <Input
                        {...field}
                        id="bufferAfter"
                        type="number"
                        disabled={loading}
                        onChange={(e) => field.onChange(e.target.valueAsNumber)}
                      />
                      {fieldState.error && <p className="text-sm text-destructive">{fieldState.error.message}</p>}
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
                        {field.value ? "Available for booking" : "Unavailable for booking"}
                      </p>
                    </div>
                    <Switch checked={field.value} onCheckedChange={field.onChange} disabled={loading} />
                  </div>
                )}
              />
            </section>

            {/* Modes Section */}
            <section className="space-y-3">
              <h3 className="text-sm font-semibold">Service Mode</h3>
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
                        active ? "border-primary bg-primary/5" : "border-input hover:bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium capitalize">{mode.toLowerCase()}</p>
                          <p className="text-xs text-muted-foreground">
                            {mode === "PHYSICAL" ? "In-person attendance." : "Online virtual session."}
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
                    {selectedPractitioners.length} of {practitioners.length} selected
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedPractitioners(practitioners.map((p) => p.id))}
                  >
                    Select all
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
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
                      placeholder="Search..."
                      className="pl-8 text-sm"
                      value={practitionerSearch}
                      onChange={(e) => setPractitionerSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="max-h-48 overflow-y-auto divide-y">
                  {loadingPractitioners ? (
                    <p className="p-4 text-center text-xs text-muted-foreground">Loading...</p>
                  ) : filteredPractitioners.length === 0 ? (
                    <p className="p-4 text-center text-xs text-muted-foreground">No practitioners found.</p>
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
                          <span className="text-sm font-medium">{getPractitionerName(p)}</span>
                          <div
                            className={`flex h-4 w-4 items-center justify-center rounded border ${
                              selected ? "bg-primary text-primary-foreground" : "border-input"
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

          <DialogFooter>
            <Button type="button" variant="outline" disabled={loading} onClick={() => handleOpenChange(false)}>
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