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
import { useRouter } from "next/navigation";

const changePasswordSchema = z.object({
  password: z.string().min(1, "Current password is required"),
  new_password: PasswordSchema,
});

const setPasswordSchema = z
  .object({
    new_password: PasswordSchema,
    confirm_password: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
type SetPasswordValues = z.infer<typeof setPasswordSchema>;

interface PasswordFormProps {
  hasPassword?: boolean;
}

export default function PasswordForm({
  hasPassword = true,
}: Readonly<PasswordFormProps>) {
  if (!hasPassword) {
    return <SetPasswordForm />;
  }
  return <ChangePasswordForm />;
}

function ChangePasswordForm() {
  const { control, handleSubmit, formState, reset } =
    useForm<ChangePasswordValues>({
      resolver: zodResolver(changePasswordSchema),
      mode: "onChange",
      defaultValues: {
        password: "",
        new_password: "",
      },
    });

  const handleChangePassword = async (data: ChangePasswordValues) => {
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
    reset();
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
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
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
            Submitting
          </>
        ) : (
          "Update Password"
        )}
      </Button>
    </form>
  );
}

function SetPasswordForm() {
  const router = useRouter();
  const { control, handleSubmit, formState, reset } =
    useForm<SetPasswordValues>({
      resolver: zodResolver(setPasswordSchema),
      mode: "onChange",
      defaultValues: {
        new_password: "",
        confirm_password: "",
      },
    });

  const handleSetPassword = async (data: SetPasswordValues) => {
    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({
      password: data.new_password,
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Password set successfully. You can now sign in with email.");
    reset();
    router.refresh();
  };

  return (
    <form
      className="flex flex-col gap-5 p-3"
      onSubmit={handleSubmit(handleSetPassword)}
    >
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
              <p className="text-sm text-red-600">{fieldState.error.message}</p>
            )}
          </div>
        )}
      />

      <Controller
        name="confirm_password"
        control={control}
        render={({ field, fieldState }) => (
          <div className="space-y-2">
            <label
              htmlFor="password-form-confirm-password"
              className="block text-sm font-medium"
            >
              Confirm Password <span className="text-red-500">*</span>
            </label>

            <PasswordInput
              id="password-form-confirm-password"
              disabled={formState.isSubmitting}
              field={field}
              autoComplete="new-password"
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
            Submitting
          </>
        ) : (
          "Set Password"
        )}
      </Button>
    </form>
  );
}
