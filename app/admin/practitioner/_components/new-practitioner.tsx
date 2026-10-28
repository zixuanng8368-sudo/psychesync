"use client";

import { useEffect, useState } from "react";
import { Plus, Check, Briefcase } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import { PasswordSchema } from "@/type/password";
import Badge from "@/components/badge";

const schema = z
  .object({
    firstName: z
      .string()
      .min(2, "First name must be at least 2 characters.")
      .trim(),

    middleName: z.string().trim().optional(),

    lastName: z
      .string()
      .min(2, "Last name must be at least 2 characters.")
      .trim(),

    email: z
      .string()
      .email("Please enter a valid email address.")
      .trim(),

    phoneNumber: z
      .string()
      .min(8, "Phone number is required.")
      .regex(/^[0-9+\-\s()]+$/, "Please enter a valid phone number.")
      .trim(),

    password: PasswordSchema,

    confirmPassword: PasswordSchema,

    qualification: z.string().trim().optional(),

    specialization: z.string().trim().optional(),

    licenseNumber: z.string().trim().optional(),

    bio: z.string().trim().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

interface AvailableService {
  id: string;
  service_name: string;
  service_code: string;
  duration: number;
  price: number;
}

export default function NewPractitionerButton() {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState<AvailableService[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: "",
      middleName: "",
      lastName: "",
      email: "",
      phoneNumber: "",
      password: "",
      confirmPassword: "",
      qualification: "",
      specialization: "",
      licenseNumber: "",
      bio: "",
    },
  });

  // Load active services via Route Handler when dialog opens
  useEffect(() => {
    if (!open) return;

    let isMounted = true;
    async function fetchServices() {
      setLoadingServices(true);
      try {
        const response = await fetch("/api/admin/practitioner");
        const json = await response.json();
        if (isMounted && json.success && json.services) {
          setServices(json.services);
        }
      } catch (err) {
        console.error("Failed to load services:", err);
      } finally {
        if (isMounted) setLoadingServices(false);
      }
    }

    fetchServices();
    return () => {
      isMounted = false;
    };
  }, [open]);

  function toggleService(serviceId: string) {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId],
    );
  }

  async function onSubmit(values: FormValues) {
    setLoading(true);

    try {
      const response = await fetch("/api/admin/practitioner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: values.firstName,
          middleName: values.middleName || "",
          lastName: values.lastName,
          email: values.email,
          phoneNumber: values.phoneNumber || "",
          password: values.password,
          qualification: values.qualification || "",
          specialization: values.specialization || "",
          licenseNumber: values.licenseNumber || "",
          bio: values.bio || "",
          serviceIds: selectedServiceIds,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        toast.error(result.error || "Failed to create practitioner.");
        return;
      }

      toast.success("Practitioner created successfully.");

      form.reset();
      setSelectedServiceIds([]);
      setOpen(false);

      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to create practitioner.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      form.reset();
      setSelectedServiceIds([]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="shrink-0 gap-1.5 shadow-xs">
          <Plus className="h-4 w-4" />
          New Practitioner
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] sm:max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Register New Practitioner</DialogTitle>
          <DialogDescription>
            Create an authentication account, professional credentials, and authorized clinical services.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6 pt-2"
          noValidate
        >
          {/* 1. Personal Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">
              Personal Information
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                name="firstName"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="practitioner-first-name"
                      className="text-xs font-medium text-foreground"
                    >
                      First Name <span className="text-destructive">*</span>
                    </label>
                    <input
                      {...field}
                      id="practitioner-first-name"
                      type="text"
                      disabled={loading}
                      placeholder="e.g. Sarah"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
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
                name="middleName"
                control={form.control}
                render={({ field }) => (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="practitioner-middle-name"
                      className="text-xs font-medium text-foreground"
                    >
                      Middle Name (Optional)
                    </label>
                    <input
                      {...field}
                      id="practitioner-middle-name"
                      type="text"
                      disabled={loading}
                      placeholder="e.g. Ann"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                name="lastName"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="practitioner-last-name"
                      className="text-xs font-medium text-foreground"
                    >
                      Last Name <span className="text-destructive">*</span>
                    </label>
                    <input
                      {...field}
                      id="practitioner-last-name"
                      type="text"
                      disabled={loading}
                      placeholder="e.g. Jenkins"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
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
                name="phoneNumber"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="practitioner-phone"
                      className="text-xs font-medium text-foreground"
                    >
                      Phone Number <span className="text-destructive">*</span>
                    </label>
                    <input
                      {...field}
                      id="practitioner-phone"
                      type="tel"
                      disabled={loading}
                      placeholder="e.g. +60 12-345 6789"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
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
          </div>

          {/* 2. Account Credentials */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">
              Account Credentials
            </h3>

            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <div className="space-y-1.5">
                  <label
                    htmlFor="practitioner-email"
                    className="text-xs font-medium text-foreground"
                  >
                    Email Address <span className="text-destructive">*</span>
                  </label>
                  <input
                    {...field}
                    id="practitioner-email"
                    type="email"
                    disabled={loading}
                    placeholder="sarah.jenkins@psychesync.com"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                  {fieldState.error && (
                    <p className="text-xs text-destructive">
                      {fieldState.error.message}
                    </p>
                  )}
                </div>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="practitioner-password"
                      className="text-xs font-medium text-foreground"
                    >
                      Password <span className="text-destructive">*</span>
                    </label>
                    <input
                      {...field}
                      id="practitioner-password"
                      type="password"
                      disabled={loading}
                      placeholder="Min 6 characters"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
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
                name="confirmPassword"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="practitioner-confirm-password"
                      className="text-xs font-medium text-foreground"
                    >
                      Confirm Password <span className="text-destructive">*</span>
                    </label>
                    <input
                      {...field}
                      id="practitioner-confirm-password"
                      type="password"
                      disabled={loading}
                      placeholder="Re-enter password"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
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
          </div>

          {/* 3. Professional Credentials */}
          <div className="space-y-4 border-t pt-4">
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">
              Professional Credentials
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                name="qualification"
                control={form.control}
                render={({ field }) => (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="practitioner-qualification"
                      className="text-xs font-medium text-foreground"
                    >
                      Qualification
                    </label>
                    <input
                      {...field}
                      id="practitioner-qualification"
                      type="text"
                      disabled={loading}
                      placeholder="e.g. Master of Clinical Psychology"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                )}
              />

              <Controller
                name="specialization"
                control={form.control}
                render={({ field }) => (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="practitioner-specialization"
                      className="text-xs font-medium text-foreground"
                    >
                      Specialization
                    </label>
                    <input
                      {...field}
                      id="practitioner-specialization"
                      type="text"
                      disabled={loading}
                      placeholder="e.g. CBT, Anxiety, Trauma"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                )}
              />
            </div>

            <Controller
              name="licenseNumber"
              control={form.control}
              render={({ field }) => (
                <div className="space-y-1.5">
                  <label
                    htmlFor="practitioner-license"
                    className="text-xs font-medium text-foreground"
                  >
                    License / Registration Number
                  </label>
                  <input
                    {...field}
                    id="practitioner-license"
                    type="text"
                    disabled={loading}
                    placeholder="e.g. CPM-2024-8891"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              )}
            />

            <Controller
              name="bio"
              control={form.control}
              render={({ field }) => (
                <div className="space-y-1.5">
                  <label
                    htmlFor="practitioner-bio"
                    className="text-xs font-medium text-foreground"
                  >
                    Biography
                  </label>
                  <textarea
                    {...field}
                    id="practitioner-bio"
                    disabled={loading}
                    placeholder="Brief background, therapeutic philosophies, and areas of expertise..."
                    rows={4}
                    className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              )}
            />
          </div>

          {/* 4. Authorized Clinical Services */}
          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Briefcase className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">
                  Assign Services
                </h3>
              </div>
              <Badge variant="outline">
                {selectedServiceIds.length} Selected
              </Badge>
            </div>

            <p className="text-xs text-muted-foreground">
              Select which clinic counselling services this practitioner is authorized to conduct:
            </p>

            {loadingServices ? (
              <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                Loading clinic services...
              </div>
            ) : services.length === 0 ? (
              <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                No active services found in clinic catalog.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                {services.map((svc) => {
                  const isSelected = selectedServiceIds.includes(svc.id);
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => toggleService(svc.id)}
                      className={`flex items-center justify-between rounded-lg border p-2.5 text-left transition-colors text-xs ${
                        isSelected
                          ? "border-primary bg-primary/5 text-foreground"
                          : "border-border hover:bg-muted/50 text-muted-foreground"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-medium text-foreground truncate">
                          {svc.service_name}
                        </p>
                        <span className="text-[11px] text-muted-foreground">
                          {svc.duration}m • RM {Number(svc.price).toFixed(2)}
                        </span>
                      </div>
                      <div
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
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
              {loading ? "Registering..." : "Register Practitioner"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
