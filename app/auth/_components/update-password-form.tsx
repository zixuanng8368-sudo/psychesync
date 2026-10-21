"use client";

import { createClient } from "@/lib/supabase/client";
import { PasswordSchema } from "@/type/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { useState } from "react";
import z from "zod";
import PasswordInput from "./password-input";

const forgetPasswordSchema = z.object({
  password: PasswordSchema,
});

type ForgetPasswordValue = z.infer<typeof forgetPasswordSchema>;

export default function UpdatePasswordForm() {
  const router = useRouter();

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");

  const { control, handleSubmit, formState } =
    useForm<ForgetPasswordValue>({
      resolver: zodResolver(forgetPasswordSchema),
      defaultValues: {
        password: "",
      },
    });

  async function handlePassword(data: ForgetPasswordValue) {
    setMessage("");
    setMessageType("");

    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({
      password: data.password,
    });

    if (error) {
      setMessage(error.message);
      setMessageType("error");
      return;
    }

    setMessage("Your password has been successfully updated.");
    setMessageType("success");
    setTimeout(async () => {
      await supabase.auth.signOut()
      router.replace("/auth/login");
      router.refresh();
    }, 2000);
  }

  return (
    <form onSubmit={handleSubmit(handlePassword)} className="space-y-4">
      <Controller
        name="password"
        control={control}
        render={({ field, fieldState }) => (
          <div className="flex flex-col space-y-2">
            <label htmlFor="update-password">New password</label>

            <PasswordInput field={field}
              disabled={false}
              id="update-password"
              type="password"
              placeholder="Enter your new password"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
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
        className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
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