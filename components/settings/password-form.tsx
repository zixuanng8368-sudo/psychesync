"use client";

import PasswordInput from "@/app/auth/_components/password-input";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";
import { Button } from "../ui/button";
import { LoaderCircle } from "lucide-react";
import { PasswordSchema } from "@/type/password";
import { createClient } from "@/lib/supabase/client";

const passwordForm = z.object({
  password: z.string().min(1, "Current password is required"),
  new_password: PasswordSchema,
});

type Password = z.infer<typeof passwordForm>;

export default function PasswordForm() {
  const { control, handleSubmit, formState, reset } = useForm<Password>({
    resolver: zodResolver(passwordForm),
    mode: "onChange",
    defaultValues: {
      password: "",
      new_password: "",
    },
  });

  const handleChangePassword = async (data: Password) => {
    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({
      current_password: data.password,
      password: data.new_password,
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Password updated successfully");
    reset()
  };

  return (
    <form
      className="flex flex-col gap-5 p-3"
      onSubmit={handleSubmit(handleChangePassword)}
    >
      <Controller
        name="password"
        control={control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="password-form-password"
              className="block text-sm font-medium"
            >
              Current Password <span className="text-red-500">*</span>
            </label>

            <PasswordInput
              id="password-form-password"
              disabled={formState.isSubmitting}
              field={field}
              autoComplete="current-password"
            />

            {fieldState.error && (
              <p className="text-sm text-red-600">
                {fieldState.error.message}
              </p>
            )}
          </div>
        )}
      />

      <Controller
        name="new_password"
        control={control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="password-form-new-password"
              className="block text-sm font-medium"
            >
              New Password <span className="text-red-500">*</span>
            </label>

            <PasswordInput
              id="password-form-new-password"
              disabled={formState.isSubmitting}
              field={field}
              autoComplete="new-password"
            />

            {fieldState.error && (
              <p className="text-sm text-red-600">
                {fieldState.error.message}
              </p>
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
            Submitting
          </>
        ) : (
          "Update Password"
        )}
      </Button>
    </form>
  );
}