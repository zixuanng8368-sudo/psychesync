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
import { createClient } from "@/utils/supabase/client";

const schema = z.object({
  serviceName: z
    .string()
    .min(3, "Service name must be at least 3 characters.")
    .trim(),

  serviceCode: z
    .string()
    .min(2, "Service code is required.")
    .trim(),

  description: z
    .string()
    .min(1, "Description is required.")
    .trim(),

  duration: z
    .number()
    .min(1, "Duration must be at least 1 minute."),

  bufferBeforeMinute: z
    .number()
    .min(0, "Buffer cannot be negative."),

  bufferAfterMinute: z
    .number()
    .min(0, "Buffer cannot be negative."),

  price: z
    .number()
    .min(0, "Price cannot be negative."),
});

type FormValues = z.infer<typeof schema>;

interface Service {
  id: string;
  service_name: string;
  service_code: string;
  description: string | null;
  duration: number;
  buffer_before_minute: number;
  buffer_after_minute: number;
  price: number;
}

interface EditServiceProps {
  service: Service;
}

export default function EditServiceDialog({
  service,
}: Readonly<EditServiceProps>) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      serviceName: service.service_name,
      serviceCode: service.service_code,
      description: service.description ?? "",
      duration: service.duration,
      bufferBeforeMinute: service.buffer_before_minute,
      bufferAfterMinute: service.buffer_after_minute,
      price: Number(service.price),
    },
  });

  async function onSubmit(values: FormValues) {
    setLoading(true);

    try {
      const serviceData = {
        service_name: values.serviceName,
        service_code: values.serviceCode,
        description: values.description,
        duration: values.duration,
        buffer_before_minute: values.bufferBeforeMinute,
        buffer_after_minute: values.bufferAfterMinute,
        price: values.price,
      };

      const { error } = await supabase
        .from("service")
        .update(serviceData)
        .eq("id", service.id);

      if (error) {
        toast.error(`Unable to update service: ${error.message}`);
        return;
      }

      toast.success("Service updated successfully.");

      setOpen(false);

      router.refresh();
    } catch (error) {
      console.error("Unexpected error:", error);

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
      form.reset({
        serviceName: service.service_name,
        serviceCode: service.service_code,
        description: service.description ?? "",
        duration: service.duration,
        bufferBeforeMinute: service.buffer_before_minute,
        bufferAfterMinute: service.buffer_after_minute,
        price: Number(service.price),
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
          <DialogTitle>Edit Service</DialogTitle>

          <DialogDescription>
            Update the details of this counselling service.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6"
          noValidate
        >
          <div className="max-h-[65vh] space-y-6 overflow-y-auto px-1 py-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                name="serviceName"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor={`edit-service-name-${service.id}`}
                      className="block text-md font-medium"
                    >
                      Service Name
                    </label>

                    <input
                      {...field}
                      id={`edit-service-name-${service.id}`}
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
                name="serviceCode"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor={`edit-service-code-${service.id}`}
                      className="block text-md font-medium"
                    >
                      Service Code
                    </label>

                    <input
                      {...field}
                      id={`edit-service-code-${service.id}`}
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

            <Controller
              name="description"
              control={form.control}
              render={({ field, fieldState }) => (
                <div className="space-y-2">
                  <label
                    htmlFor={`edit-service-description-${service.id}`}
                    className="block text-md font-medium"
                  >
                    Service Description
                  </label>

                  <textarea
                    {...field}
                    id={`edit-service-description-${service.id}`}
                    disabled={loading}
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

            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                name="duration"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor={`edit-service-duration-${service.id}`}
                      className="block text-md font-medium"
                    >
                      Duration (Minutes)
                    </label>

                    <input
                      {...field}
                      id={`edit-service-duration-${service.id}`}
                      type="number"
                      onChange={(e) => field.onChange(Number.parseInt(e.target.value))}
                      min="1"
                      step="1"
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
                name="price"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor={`edit-service-price-${service.id}`}
                      className="block text-md font-medium"
                    >
                      Price (RM)
                    </label>

                    <input
                      {...field}
                      id={`edit-service-price-${service.id}`}
                      type="number"
                      onChange={(e) => field.onChange(Number.parseFloat(e.target.value))}
                      min="0"
                      step="0.01"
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
                name="bufferBeforeMinute"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor={`edit-service-buffer-before-${service.id}`}
                      className="block text-md font-medium"
                    >
                      Buffer Before (Minutes)
                    </label>

                    <input
                      {...field}
                      id={`edit-service-buffer-before-${service.id}`}
                      type="number"
                      onChange={(e) => field.onChange(Number.parseInt(e.target.value))}
                      min="0"
                      step="1"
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
                name="bufferAfterMinute"
                control={form.control}
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <label
                      htmlFor={`edit-service-buffer-after-${service.id}`}
                      className="block text-md font-medium"
                    >
                      Buffer After (Minutes)
                    </label>

                    <input
                      {...field}
                      id={`edit-service-buffer-after-${service.id}`}
                      type="number"
                      onChange={(e) => field.onChange(Number.parseInt(e.target.value))}
                      min="0"
                      step="1"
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

