"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Check, Briefcase } from "lucide-react";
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
import Badge from "@/components/badge";

const schema = z.object({
  firstName: z.string().min(1, "First name is required.").trim(),
  middleName: z.string().trim().optional(),
  lastName: z.string().min(1, "Last name is required.").trim(),
  phoneNumber: z.string().trim().optional(),
  qualification: z.string().trim().optional(),
  specialization: z.string().trim().optional(),
  licenseNumber: z.string().trim().optional(),
  bio: z.string().trim().optional(),
});

type FormValues = z.infer<typeof schema>;

interface PractitionerProfile {
  practitioner_id: string;
  qualification: string | null;
  specialization: string | null;
  license_number: string | null;
  bio: string | null;
  created_at?: string;
  updated_at?: string;
}

interface AvailableService {
  id: string;
  service_name: string;
  service_code: string;
  duration: number;
  price: number;
}

interface Practitioner {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone_number?: string | null;
  practitioner_profile: PractitionerProfile | PractitionerProfile[] | null;
  practitioner_service?: Array<{ service_id: string }> | null;
}

interface EditPractitionerProps {
  practitioner: Practitioner;
}

export default function EditPractitionerDialog({
  practitioner,
}: Readonly<EditPractitionerProps>) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState<AvailableService[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);

  const router = useRouter();

  const profile = Array.isArray(practitioner.practitioner_profile)
    ? practitioner.practitioner_profile[0] ?? null
    : practitioner.practitioner_profile;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: practitioner.first_name ?? "",
      middleName: practitioner.middle_name ?? "",
      lastName: practitioner.last_name ?? "",
      phoneNumber: practitioner.phone_number ?? "",
      qualification: profile?.qualification ?? "",
      specialization: profile?.specialization ?? "",
      licenseNumber: profile?.license_number ?? "",
      bio: profile?.bio ?? "",
    },
  });

  // Load clinic services via Route Handler when dialog opens
  useEffect(() => {
    if (!open) return;

    let isMounted = true;
    async function loadServices() {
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

    loadServices();

    // Initialize with current practitioner services
    if (practitioner.practitioner_service) {
      setSelectedServiceIds(
        practitioner.practitioner_service.map((ps) => ps.service_id),
      );
    }

    return () => {
      isMounted = false;
    };
  }, [open, practitioner.practitioner_service]);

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
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: practitioner.id,
          firstName: values.firstName,
          middleName: values.middleName || "",
          lastName: values.lastName,
          phoneNumber: values.phoneNumber || "",
          qualification: values.qualification || "",
          specialization: values.specialization || "",
          licenseNumber: values.licenseNumber || "",
          bio: values.bio || "",
          serviceIds: selectedServiceIds,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        toast.error(result.error || "Unable to update practitioner profile.");
        return;
      }

      toast.success("Practitioner updated successfully.");
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unexpected error updating practitioner.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleOpenChange(value: boolean) {
    setOpen(value);

    if (value) {
      const currentProfile = Array.isArray(practitioner.practitioner_profile)
        ? practitioner.practitioner_profile[0] ?? null
        : practitioner.practitioner_profile;

      form.reset({
        firstName: practitioner.first_name ?? "",
        middleName: practitioner.middle_name ?? "",
        lastName: practitioner.last_name ?? "",
        phoneNumber: practitioner.phone_number ?? "",
        qualification: currentProfile?.qualification ?? "",
        specialization: currentProfile?.specialization ?? "",
        licenseNumber: currentProfile?.license_number ?? "",
        bio: currentProfile?.bio ?? "",
      });

      if (practitioner.practitioner_service) {
        setSelectedServiceIds(
          practitioner.practitioner_service.map((ps) => ps.service_id),
        );
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-8 gap-1.5 shadow-2xs">
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] sm:max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Practitioner Profile</DialogTitle>
          <DialogDescription>
            Update personal information, credentials, and authorized clinical services.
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
                      htmlFor={`edit-practitioner-first-name-${practitioner.id}`}
                      className="text-xs font-medium text-foreground"
                    >
                      First Name <span className="text-destructive">*</span>
                    </label>
                    <input
                      {...field}
                      id={`edit-practitioner-first-name-${practitioner.id}`}
                      type="text"
                      disabled={loading}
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
                      htmlFor={`edit-practitioner-middle-name-${practitioner.id}`}
                      className="text-xs font-medium text-foreground"
                    >
                      Middle Name
                    </label>
                    <input
                      {...field}
                      id={`edit-practitioner-middle-name-${practitioner.id}`}
                      type="text"
                      disabled={loading}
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
                      htmlFor={`edit-practitioner-last-name-${practitioner.id}`}
                      className="text-xs font-medium text-foreground"
                    >
                      Last Name <span className="text-destructive">*</span>
                    </label>
                    <input
                      {...field}
                      id={`edit-practitioner-last-name-${practitioner.id}`}
                      type="text"
                      disabled={loading}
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
                render={({ field }) => (
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`edit-practitioner-phone-${practitioner.id}`}
                      className="text-xs font-medium text-foreground"
                    >
                      Phone Number
                    </label>
                    <input
                      {...field}
                      id={`edit-practitioner-phone-${practitioner.id}`}
                      type="tel"
                      disabled={loading}
                      placeholder="e.g. +60 12-345 6789"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                )}
              />
            </div>
          </div>

          {/* 2. Professional Credentials */}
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
                      htmlFor={`edit-practitioner-qualification-${practitioner.id}`}
                      className="text-xs font-medium text-foreground"
                    >
                      Qualification
                    </label>
                    <input
                      {...field}
                      id={`edit-practitioner-qualification-${practitioner.id}`}
                      type="text"
                      disabled={loading}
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
                      htmlFor={`edit-practitioner-specialization-${practitioner.id}`}
                      className="text-xs font-medium text-foreground"
                    >
                      Specialization
                    </label>
                    <input
                      {...field}
                      id={`edit-practitioner-specialization-${practitioner.id}`}
                      type="text"
                      disabled={loading}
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
                    htmlFor={`edit-practitioner-license-${practitioner.id}`}
                    className="text-xs font-medium text-foreground"
                  >
                    License Number
                  </label>
                  <input
                    {...field}
                    id={`edit-practitioner-license-${practitioner.id}`}
                    type="text"
                    disabled={loading}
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
                    htmlFor={`edit-practitioner-bio-${practitioner.id}`}
                    className="text-xs font-medium text-foreground"
                  >
                    Biography
                  </label>
                  <textarea
                    {...field}
                    id={`edit-practitioner-bio-${practitioner.id}`}
                    disabled={loading}
                    rows={4}
                    className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              )}
            />
          </div>

          {/* 3. Authorized Clinical Services */}
          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Briefcase className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">
                  Authorized Clinical Services
                </h3>
              </div>
              <Badge variant="outline">
                {selectedServiceIds.length} Selected
              </Badge>
            </div>

            <p className="text-xs text-muted-foreground">
              Select or deselect counselling services this practitioner can offer:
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
              onClick={() => setOpen(false)}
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
