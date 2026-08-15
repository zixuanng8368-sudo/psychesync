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
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";

const schema = z.object({
  serviceName: z
    .string()
    .min(3, "Service name must be at least 3 characters.")
    .trim(),
  serviceCode: z.string().min(2, "Service code is required.").trim(),

  description: z.string().min(1, "Description is required").trim(),
  duration: z
    .number()
    .min(1, "Duration must be at least 1 minute.")
    .int()
    .positive(),
  isActive: z.boolean(),
  bufferBeforeMinute: z.number().min(0).int().positive(),
  bufferAfterMinute: z.number().min(0).int().positive(),
  price: z.number().min(0),
});

type FormValues = z.infer<typeof schema>;

export default function NewServiceButton() {
  const router = useRouter();
  const [open, setOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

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

  async function onSubmit(values: FormValues) {
    setLoading(true);

    const supabase = createClient();

    try {
      const serviceData = {
        service_name: values.serviceName,
        service_code: values.serviceCode,
        description: values.description,
        duration: values.duration,
        is_active: values.isActive,
        buffer_before_minute: values.bufferBeforeMinute,
        buffer_after_minute: values.bufferAfterMinute,
        price: values.price,
      };
      const { error } = await supabase.from("service").insert(serviceData);

      if (error) {
        console.error("Create service error:", error);
        if(error.code === "23505")

        toast.error("Duplicated Service Name or Service Code");
        else{
          toast.error("Failed to created new service.")
        }
        return;
      }

      toast.success("Service created successfully.");

      form.reset();
      setOpen(false);
    } catch (error) {
      console.error("Unexpected error:", error);

      toast.error(
        error instanceof Error ? error.message : "Something went wrong.",
      );
      router.refresh()
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          New Service
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Create Service</DialogTitle>

          <DialogDescription>
            Add a new counselling service available for booking.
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
                      htmlFor="service-form-name"
                      className="block text-md font-medium"
                    >
                      Service Name
                    </label>
                    <input
                      {...field}
                      id="service-form-name"
                      type="text"
                      disabled={loading}
                      placeholder="Individual Counselling"
                      className="
                        w-full
                        rounded-md
                        border
                        border-input
                        bg-background
                        px-3
                        py-2
                        text-sm
                        outline-none
                        focus:ring-2
                        focus:ring-primary
                    "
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
                      htmlFor="service-form-code"
                      className="block text-md font-medium"
                    >
                      Service Code
                    </label>
                    <input
                      {...field}
                      id="service-form-code"
                      type="text"
                      disabled={loading}
                      placeholder="SRV001"
                      className="
                        w-full
                        rounded-md
                        border
                        border-input
                        bg-background
                        px-3
                        py-2
                        text-sm
                        outline-none
                        focus:ring-2
                        focus:ring-primary
                    "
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
                    htmlFor="service-form-description"
                    className="block text-md font-medium"
                  >
                    Service Description
                  </label>
                  <textarea
                    {...field}
                    id="service-form-description"
                    disabled={loading}
                    placeholder="Describe this counselling service..."
                    rows={5}
                    className="
                        w-full
                        rounded-md
                        border
                        border-input
                        bg-background
                        px-3
                        py-2
                        text-sm
                        outline-none
                        focus:ring-2
                        focus:ring-primary
                    "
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
                      htmlFor="service-form-duration"
                      className="block text-md font-medium"
                    >
                      Duration (Minutes)
                    </label>
                    <input
                      {...field}
                      id="service-form-duration"
                      onChange={(e) =>
                        field.onChange(Number.parseInt(e.target.value))
                      }
                      type="number"
                      step="1"
                      min="0"
                      disabled={loading}
                      className="
                        w-full
                        rounded-md
                        border
                        border-input
                        bg-background
                        px-3
                        py-2
                        text-sm
                        outline-none
                        focus:ring-2
                        focus:ring-primary
                    "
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
                      htmlFor="service-form-price"
                      className="block text-md font-medium"
                    >
                      Price (RM)
                    </label>
                    <input
                      {...field}
                      id="service-form-price"
                      onChange={(e) =>
                        field.onChange(Number.parseFloat(e.target.value))
                      }
                      type="number"
                      step="0.01"
                      min="0"
                      disabled={loading}
                      className="
                        w-full
                        rounded-md
                        border
                        border-input
                        bg-background
                        px-3
                        py-2
                        text-sm
                        outline-none
                        focus:ring-2
                        focus:ring-primary
                    "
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
                      htmlFor="service-form-buffer-before"
                      className="block text-md font-medium"
                    >
                      Buffer Before (Minutes)
                    </label>
                    <input
                      {...field}
                      id="service-form-buffer-before"
                      onChange={(e) =>
                        field.onChange(Number.parseInt(e.target.value))
                      }
                      type="number"
                      step="1"
                      min="0"
                      disabled={loading}
                      className="
                        w-full
                        rounded-md
                        border
                        border-input
                        bg-background
                        px-3
                        py-2
                        text-sm
                        outline-none
                        focus:ring-2
                        focus:ring-primary
                    "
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
                      htmlFor="service-form-buffer-after"
                      className="block text-md font-medium"
                    >
                      Buffer After (Minutes)
                    </label>
                    <input
                      {...field}
                      id="service-form-buffer-after"
                      onChange={(e) =>
                        field.onChange(Number.parseInt(e.target.value))
                      }
                      type="number"
                      step="1"
                      min="0"
                      disabled={loading}
                      className="
                        w-full
                        rounded-md
                        border
                        border-input
                        bg-background
                        px-3
                        py-2
                        text-sm
                        outline-none
                        focus:ring-2
                        focus:ring-primary
                    "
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
              onClick={() => setOpen(false)}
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
