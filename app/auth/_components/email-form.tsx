"use client";

import { Button } from "@/components/ui/button";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useState } from "react";
import { z } from "zod";

import { createClient } from "@/lib/supabase/client";

const EmailSchema = z.object({
  email: z.email(),
});

type EmailValue = z.infer<typeof EmailSchema>;

export default function EmailForm() {
  const supabase = createClient();

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");

  const { control, formState, handleSubmit } = useForm<EmailValue>({
    resolver: zodResolver(EmailSchema),
    defaultValues: {
      email: "",
    },
  });

  async function handleEmail(data: EmailValue) {
    setMessage("");
    setMessageType("");

    const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/update-password`,
    });

    if (error) {
      setMessage(error.message);
      setMessageType("error");
      return;
    }

    setMessage(
      "If an account exists with this email, we've sent you a password reset link. Please check your inbox or spam folder.",
    );
    setMessageType("success");
  }

  return (
    <form onSubmit={handleSubmit(handleEmail)} className="space-y-4">
      <Controller
        name="email"
        control={control}
        render={({ field, fieldState }) => (
          <div className="space-y-2 flex flex-col">
            <label htmlFor="email-form-email">Email address</label>

            <input
              {...field}
              id="email-form-email"
              type="email"
              className="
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
              placeholder="Enter your email address"
            />

            {fieldState.invalid && (
              <p className="text-sm text-red-600">
                {fieldState.error?.message}
              </p>
            )}
          </div>
        )}
      />

      <Button type="submit" disabled={formState.isSubmitting}>
        {formState.isSubmitting ? "Sending..." : "Send reset link"}
      </Button>

      {message && (
        <p
          className={`text-sm ${
            messageType === "error" ? "text-red-600" : "text-green-600"
          }`}
        >
          {message}
        </p>
      )}
    </form>
  );
}
