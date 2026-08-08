"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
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
import { createPractitioner } from "../action";


const schema = z
  .object({
    firstName: z
      .string()
      .min(2, "First name must be at least 2 characters.")
      .trim(),

    middleName: z.string().trim(),

    lastName: z
      .string()
      .min(2, "Last name must be at least 2 characters.")
      .trim(),

    email: z
      .email("Please enter a valid email address.")
      .trim(),

    password: z
      .string()
      .min(6, "Password must be at least 8 characters."),

    confirmPassword: z
      .string()
      .min(6, "Please confirm the password."),

    qualification: z.string().trim(),

    specialization: z.string().trim(),

    licenseNumber: z.string().trim(),

    bio: z.string().trim(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

export default function NewPractitionerButton() {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: "",
      middleName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
      qualification: "",
      specialization: "",
      licenseNumber: "",
      bio: "",
    },
  });

  async function onSubmit(values: FormValues) {
    setLoading(true);

    try {
      const result = await createPractitioner({
        firstName: values.firstName,
        middleName: values.middleName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
        qualification: values.qualification,
        specialization: values.specialization,
        licenseNumber: values.licenseNumber,
        bio: values.bio,
      });

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success("Practitioner created successfully.");

      form.reset();
      setOpen(false);

      // Refresh the practitioner table so the new practitioner appears.
      router.refresh();
    } catch (error) {
      console.error("Create practitioner error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to create practitioner.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          New Practitioner
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create Practitioner</DialogTitle>

          <DialogDescription>
            Create a login account and practitioner profile.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6"
          noValidate
        >
          <div className="max-h-[65vh] space-y-6 overflow-y-auto px-1 py-2">
            {/* Personal information */}
            <div className="space-y-4">
              <h3 className="font-semibold">Personal Information</h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="firstName"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor="practitioner-first-name"
                        className="block text-sm font-medium"
                      >
                        First Name
                      </label>

                      <input
                        {...field}
                        id="practitioner-first-name"
                        type="text"
                        disabled={loading}
                        placeholder="John"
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
                  render={({ field }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor="practitioner-middle-name"
                        className="block text-sm font-medium"
                      >
                        Middle Name
                      </label>

                      <input
                        {...field}
                        id="practitioner-middle-name"
                        type="text"
                        disabled={loading}
                        placeholder="Michael"
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                  )}
                />
              </div>

              <Controller
                name="lastName"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor="practitioner-last-name"
                      className="block text-sm font-medium"
                    >
                      Last Name
                    </label>

                    <input
                      {...field}
                      id="practitioner-last-name"
                      type="text"
                      disabled={loading}
                      placeholder="Smith"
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

            {/* Account information */}
            <div className="space-y-4">
              <h3 className="font-semibold">Account Information</h3>

              <Controller
                name="email"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor="practitioner-email"
                      className="block text-sm font-medium"
                    >
                      Email
                    </label>

                    <input
                      {...field}
                      id="practitioner-email"
                      type="email"
                      disabled={loading}
                      placeholder="john@example.com"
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

              <div className="grid gap-4 sm:grid-cols-2">
                <Controller
                  name="password"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor="practitioner-password"
                        className="block text-sm font-medium"
                      >
                        Password
                      </label>

                      <input
                        {...field}
                        id="practitioner-password"
                        type="password"
                        disabled={loading}
                        placeholder="Minimum 6 characters"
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
                  name="confirmPassword"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-2">
                      <label
                        htmlFor="practitioner-confirm-password"
                        className="block text-sm font-medium"
                      >
                        Confirm Password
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
                        <p className="text-sm text-destructive">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />
              </div>
            </div>

            {/* Professional information */}
            <div className="space-y-4">
              <h3 className="font-semibold">Professional Information</h3>

              <Controller
                name="qualification"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor="practitioner-qualification"
                      className="block text-sm font-medium"
                    >
                      Qualification
                    </label>

                    <input
                      {...field}
                      id="practitioner-qualification"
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
                      htmlFor="practitioner-specialization"
                      className="block text-sm font-medium"
                    >
                      Specialization
                    </label>

                    <input
                      {...field}
                      id="practitioner-specialization"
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

              <Controller
                name="licenseNumber"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor="practitioner-license"
                      className="block text-sm font-medium"
                    >
                      License Number
                    </label>

                    <input
                      {...field}
                      id="practitioner-license"
                      type="text"
                      disabled={loading}
                      placeholder="LIC001"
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
                      htmlFor="practitioner-bio"
                      className="block text-sm font-medium"
                    >
                      Bio
                    </label>

                    <textarea
                      {...field}
                      id="practitioner-bio"
                      disabled={loading}
                      placeholder="Brief professional biography..."
                      rows={5}
                      className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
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
              {loading ? "Creating..." : "Create Practitioner"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}