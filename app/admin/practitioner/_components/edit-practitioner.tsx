"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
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
import { createClient } from "@/lib/supabase/client";

const schema = z.object({
  firstName: z.string().min(1, "First name is required.").trim(),

  middleName: z.string().trim(),

  lastName: z.string().min(1, "Last name is required.").trim(),

  qualification: z.string().trim(),

  specialization: z.string().trim(),

  licenseNumber: z.string().trim(),

  bio: z.string().trim(),
});

type FormValues = z.infer<typeof schema>;

interface PractitionerProfile {
  practitioner_id: string;
  qualification: string | null;
  specialization: string | null;
  license_number: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

interface Practitioner {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;

  practitioner_profile: PractitionerProfile | PractitionerProfile[] | null;
}

interface EditPractitionerProps {
  practitioner: Practitioner;
}

export default function EditPractitionerDialog({
  practitioner,
}: Readonly<EditPractitionerProps>) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  /*
   * Supabase may return the relationship as either
   * an object or an array depending on the relationship
   * definition.
   *
   * Normalize it into one profile object.
   */
  const profile = Array.isArray(practitioner.practitioner_profile)
    ? practitioner.practitioner_profile[0] ?? null
    : practitioner.practitioner_profile;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),

    defaultValues: {
      firstName: practitioner.first_name ?? "",
      middleName: practitioner.middle_name ?? "",
      lastName: practitioner.last_name ?? "",

      qualification: profile?.qualification ?? "",
      specialization: profile?.specialization ?? "",
      licenseNumber: profile?.license_number ?? "",
      bio: profile?.bio ?? "",
    },
  });

  async function onSubmit(values: FormValues) {
    setLoading(true);

    try {
      /*
       * Step 1:
       * Update personal information in users.
       */
      const { error: userError } = await supabase
        .from("user_profile")
        .update({
          first_name: values.firstName,
          middle_name: values.middleName || null,
          last_name: values.lastName,
        })
        .eq("id", practitioner.id);

      if (userError) {
        console.error("Update practitioner user error:", userError);

        toast.error(
          `Unable to update practitioner: ${userError.message}`,
        );

        return;
      }

      /*
       * Step 2:
       * Update professional information in
       * practitioner_profile.
       */
      const { error: profileError } = await supabase
        .from("practitioner_profile")
        .update({
          qualification: values.qualification || null,
          specialization: values.specialization || null,
          license_number: values.licenseNumber || null,
          bio: values.bio || null,
          updated_at: new Date().toISOString(),
        })
        .eq("practitioner_id", practitioner.id);

      if (profileError) {
        console.error(
          "Update practitioner profile error:",
          profileError,
        );

        toast.error(
          `Unable to update practitioner profile: ${profileError.message}`,
        );

        return;
      }

      toast.success("Practitioner updated successfully.");

      setOpen(false);

      router.refresh();
    } catch (error) {
      console.error(
        "Unexpected update practitioner error:",
        error,
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleOpenChange(value: boolean) {
    setOpen(value);

    if (value) {
      /*
       * Get the latest profile from the practitioner
       * object passed from the table.
       */
      const currentProfile = Array.isArray(
        practitioner.practitioner_profile,
      )
        ? practitioner.practitioner_profile[0] ?? null
        : practitioner.practitioner_profile;

      /*
       * Populate the form with the current database values.
       */
      form.reset({
        firstName: practitioner.first_name ?? "",
        middleName: practitioner.middle_name ?? "",
        lastName: practitioner.last_name ?? "",

        qualification: currentProfile?.qualification ?? "",
        specialization: currentProfile?.specialization ?? "",
        licenseNumber: currentProfile?.license_number ?? "",
        bio: currentProfile?.bio ?? "",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Pencil className="mr-2 h-4 w-4" />
          Edit
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Practitioner</DialogTitle>

          <DialogDescription>
            Update the practitioner&apos;s personal and professional
            information.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6"
          noValidate
        >
          <div className="max-h-[65vh] space-y-6 overflow-y-auto px-1 py-2">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">
                Personal Information
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="firstName"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor={`edit-practitioner-first-name-${practitioner.id}`}
                        className="block text-md font-medium"
                      >
                        First Name
                      </label>

                      <input
                        {...field}
                        id={`edit-practitioner-first-name-${practitioner.id}`}
                        type="text"
                        disabled={loading}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                      />

                      {fieldState.error && (
                        <p className="text-sm text-destructive">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />

                <Controller
                  name="middleName"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor={`edit-practitioner-middle-name-${practitioner.id}`}
                        className="block text-md font-medium"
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

                      {fieldState.error && (
                        <p className="text-sm text-destructive">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />

                <Controller
                  name="lastName"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor={`edit-practitioner-last-name-${practitioner.id}`}
                        className="block text-md font-medium"
                      >
                        Last Name
                      </label>

                      <input
                        {...field}
                        id={`edit-practitioner-last-name-${practitioner.id}`}
                        type="text"
                        disabled={loading}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                      />

                      {fieldState.error && (
                        <p className="text-sm text-destructive">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />
              </div>
            </div>

            {/* Professional Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">
                Professional Information
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="qualification"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor={`edit-practitioner-qualification-${practitioner.id}`}
                        className="block text-md font-medium"
                      >
                        Qualification
                      </label>

                      <input
                        {...field}
                        id={`edit-practitioner-qualification-${practitioner.id}`}
                        type="text"
                        disabled={loading}
                        placeholder="Master of Counselling"
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                      />

                      {fieldState.error && (
                        <p className="text-sm text-destructive">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />

                <Controller
                  name="specialization"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor={`edit-practitioner-specialization-${practitioner.id}`}
                        className="block text-md font-medium"
                      >
                        Specialization
                      </label>

                      <input
                        {...field}
                        id={`edit-practitioner-specialization-${practitioner.id}`}
                        type="text"
                        disabled={loading}
                        placeholder="Clinical Counselling"
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                      />

                      {fieldState.error && (
                        <p className="text-sm text-destructive">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />
              </div>

              <Controller
                name="licenseNumber"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor={`edit-practitioner-license-${practitioner.id}`}
                      className="block text-md font-medium"
                    >
                      License Number
                    </label>

                    <input
                      {...field}
                      id={`edit-practitioner-license-${practitioner.id}`}
                      type="text"
                      disabled={loading}
                      placeholder="L123456"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />

                    {fieldState.error && (
                      <p className="text-sm text-destructive">
                        {fieldState.error.message}
                      </p>
                    )}
                  </div>
                )}
              />

              <Controller
                name="bio"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor={`edit-practitioner-bio-${practitioner.id}`}
                      className="block text-md font-medium"
                    >
                      Bio
                    </label>

                    <textarea
                      {...field}
                      id={`edit-practitioner-bio-${practitioner.id}`}
                      disabled={loading}
                      placeholder="Brief professional biography..."
                      rows={5}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                    />

                    {fieldState.error && (
                      <p className="text-sm text-destructive">
                        {fieldState.error.message}
                      </p>
                    )}
                  </div>
                )}
              />
            </div>
          </div>

          <DialogFooter>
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

