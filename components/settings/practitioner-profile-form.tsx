"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";

const practitionerProfileSchema = z.object({
  qualification: z.string().max(200, "Qualification is too long").optional(),
  specialization: z.string().max(200, "Specialization is too long").optional(),
  license_number: z.string().max(100, "License number is too long").optional(),
  bio: z.string().max(2000, "Bio is too long").optional(),
});

type PractitionerProfileValues = z.infer<typeof practitionerProfileSchema>;

interface PractitionerProfileFormProps {
  qualification: string;
  specialization: string;
  license_number: string;
  bio: string;
}

export default function PractitionerProfileForm({
  qualification,
  specialization,
  license_number,
  bio,
}: Readonly<PractitionerProfileFormProps>) {
  const router = useRouter();

  const { control, handleSubmit, formState } =
    useForm<PractitionerProfileValues>({
      resolver: zodResolver(practitionerProfileSchema),
      mode: "onChange",
      defaultValues: {
        qualification,
        specialization,
        license_number,
        bio,
      },
    });

  const handleSave = async (values: PractitionerProfileValues) => {
    try {
      const response = await fetch("/api/practitioner/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        toast.error(result.error || "Failed to update clinical credentials.");
        return;
      }

      toast.success("Clinical credentials updated successfully.");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update clinical credentials.",
      );
    }
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(handleSave)}>
      <Controller
        name="qualification"
        control={control}
        render={({ field, fieldState }) => (
          <div className="space-y-1.5">
            <label
              htmlFor="practitioner-qualification"
              className="block text-sm font-medium"
            >
              Qualification
            </label>
            <Input
              id="practitioner-qualification"
              placeholder="e.g. Master of Counselling"
              disabled={formState.isSubmitting}
              {...field}
            />
            {fieldState.error && (
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
            )}
          </div>
        )}
      />

      <Controller
        name="specialization"
        control={control}
        render={({ field, fieldState }) => (
          <div className="space-y-1.5">
            <label
              htmlFor="practitioner-specialization"
              className="block text-sm font-medium"
            >
              Specialization
            </label>
            <Input
              id="practitioner-specialization"
              placeholder="e.g. CBT, Anxiety, Trauma"
              disabled={formState.isSubmitting}
              {...field}
            />
            {fieldState.error && (
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
            )}
          </div>
        )}
      />

      <Controller
        name="license_number"
        control={control}
        render={({ field, fieldState }) => (
          <div className="space-y-1.5">
            <label
              htmlFor="practitioner-license"
              className="block text-sm font-medium"
            >
              License Number
            </label>
            <Input
              id="practitioner-license"
              placeholder="e.g. KB-12345"
              disabled={formState.isSubmitting}
              {...field}
            />
            {fieldState.error && (
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
            )}
          </div>
        )}
      />

      <Controller
        name="bio"
        control={control}
        render={({ field, fieldState }) => (
          <div className="space-y-1.5">
            <label
              htmlFor="practitioner-bio"
              className="block text-sm font-medium"
            >
              Clinical Bio
            </label>
            <Textarea
              id="practitioner-bio"
              rows={4}
              placeholder="Share your clinical approach and areas of focus..."
              disabled={formState.isSubmitting}
              {...field}
            />
            {fieldState.error && (
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
            )}
          </div>
        )}
      />

      <Button
        type="submit"
        disabled={!formState.isValid || formState.isSubmitting}
      >
        {formState.isSubmitting ? (
          <>
            <LoaderCircle className="animate-spin" />
            Saving...
          </>
        ) : (
          "Save Credentials"
        )}
      </Button>
    </form>
  );
}
