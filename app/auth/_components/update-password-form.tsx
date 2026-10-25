"use client";

import { createClient } from "@/lib/supabase/client";
import { PasswordSchema } from "@/type/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import z from "zod";
import PasswordInput from "./password-input";

const forgetPasswordSchema = z
  .object({
    password: PasswordSchema,
    confirmPassword: PasswordSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type ForgetPasswordValue = z.infer<typeof forgetPasswordSchema>;

export default function UpdatePasswordForm() {
  const router = useRouter();
  const supabase = createClient();

  const [sessionChecking, setSessionChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");

  useEffect(() => {
    async function checkSession() {
      const { data } = await supabase.auth.getSession();
      setHasSession(Boolean(data.session));
      setSessionChecking(false);
    }
    checkSession();
  }, [supabase]);

  const { control, handleSubmit, formState } =
    useForm<ForgetPasswordValue>({
      resolver: zodResolver(forgetPasswordSchema),
      defaultValues: {
        password: "",
        confirmPassword: "",
      },
    });

  async function handlePassword(data: ForgetPasswordValue) {
    setMessage("");
    setMessageType("");

    const { error } = await supabase.auth.updateUser({
      password: data.password,
    });

    if (error) {
      setMessage(error.message);
      setMessageType("error");
      return;
    }

    setMessage("Your password has been successfully updated. Redirecting to login...");
    setMessageType("success");

    setTimeout(async () => {
      await supabase.auth.signOut();
      router.replace("/auth/login");
      router.refresh();
    }, 2000);
  }

  if (sessionChecking) {
    return <p className="text-sm text-muted-foreground text-center py-4">Validating session...</p>;
  }

  if (!hasSession) {
    return (
      <div className="space-y-4 text-center py-2">
        <p className="text-sm text-destructive">
          Your password reset link is invalid or has expired.
        </p>
        <Link
          href="/auth/forgot-password"
          className="inline-block rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Request New Reset Link
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(handlePassword)} className="space-y-4">
      <Controller
        name="password"
        control={control}
        render={({ field, fieldState }) => (
          <div className="flex flex-col space-y-2">
            <label htmlFor="update-password" className="text-sm font-medium">New password</label>

            <PasswordInput
              field={field}
              disabled={formState.isSubmitting}
              id="update-password"
              placeholder="Enter your new password"
              autoComplete="new-password"
            />

            {fieldState.invalid && (
              <p className="text-sm text-red-600">
                {fieldState.error?.message}
              </p>
            )}
          </div>
        )}
      />

      <Controller
        name="confirmPassword"
        control={control}
        render={({ field, fieldState }) => (
          <div className="flex flex-col space-y-2">
            <label htmlFor="update-confirm-password" className="text-sm font-medium">Confirm new password</label>

            <PasswordInput
              field={field}
              disabled={formState.isSubmitting}
              id="update-confirm-password"
              placeholder="Re-enter your new password"
              autoComplete="new-password"
            />

            {fieldState.invalid && (
              <p className="text-sm text-red-600">
                {fieldState.error?.message}
              </p>
            )}
          </div>
        )}
      />

      <button
        type="submit"
        disabled={formState.isSubmitting}
        className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {formState.isSubmitting ? "Updating..." : "Update password"}
      </button>

      {message && (
        <p
          className={`text-sm ${
            messageType === "error"
              ? "text-red-600"
              : "text-green-600"
          }`}
        >
          {message}
        </p>
      )}
    </form>
  );
}
