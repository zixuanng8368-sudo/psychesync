"use client";

import { createClient } from "@/lib/supabase/client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const mfaSchema = z.object({
  code: z
    .string()
    .length(6, "Verification code must be 6 digits.")
    .regex(/^\d{6}$/, "Verification code must contain only digits."),
});

type MFAFormValues = z.infer<typeof mfaSchema>;

export default function MFAForm() {
  const [loading, setLoading] = useState(false);

  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo");

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<MFAFormValues>({
    resolver: zodResolver(mfaSchema),
    defaultValues: {
      code: "",
    },
  });

  const code = watch("code");

  // ----------------------------------------
  // Check that the user has a verified TOTP
  // ----------------------------------------

  useEffect(() => {
    async function checkMfaFactor() {
      const { data, error } = await supabase.auth.mfa.listFactors();

      if (error) {
        console.error("MFA factor error:", error);
        toast.error("Unable to load MFA information.");
        return;
      }

      const hasVerifiedTotp = data.totp.some(
        (factor) => factor.status === "verified"
      );

      if (!hasVerifiedTotp) {
        toast.error("No verified MFA factor found.");
        router.push("/auth/login");
      }
    }

    checkMfaFactor();
  }, [router, supabase]);

  // ----------------------------------------
  // Verify MFA
  // ----------------------------------------

  async function handleVerify(values: MFAFormValues) {
    setLoading(true);

    try {
      // ----------------------------------------
      // 1. Get verified TOTP factor
      // ----------------------------------------

      const { data, error } = await supabase.auth.mfa.listFactors();

      if (error) {
        console.error("MFA factor error:", error);
        toast.error("Unable to load MFA information.");
        return;
      }

      const factor = data.totp.find(
        (factor) => factor.status === "verified"
      );

      if (!factor) {
        toast.error("No verified MFA factor found.");
        router.push("/auth/login");
        return;
      }

      // ----------------------------------------
      // 2. Verify TOTP code
      // ----------------------------------------

      const { error: verifyError } =
        await supabase.auth.mfa.challengeAndVerify({
          factorId: factor.id,
          code: values.code,
        });

      if (verifyError) {
        console.error("MFA verification error:", verifyError);

        toast.error("Invalid verification code. Please try again.");

        setValue("code", "");

        return;
      }

      // ----------------------------------------
      // 3. Confirm AAL2
      // ----------------------------------------

      const { data: aal, error: aalError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

      if (aalError) {
        console.error("AAL error:", aalError);
        toast.error(
          "Unable to verify your authentication status."
        );
        return;
      }

      if (aal.currentLevel !== "aal2") {
        toast.error("MFA verification was not completed.");
        return;
      }

      // ----------------------------------------
      // 4. Get authenticated user
      // ----------------------------------------

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error("User error:", userError);
        toast.error("Unable to get user information.");
        return;
      }

      // ----------------------------------------
      // 5. Get user's role
      // ----------------------------------------

      const { data: profile, error: profileError } =
        await supabase
          .from("user_profile")
          .select("role")
          .eq("user_id", user.id)
          .single();

      if (profileError) {
        console.error("Profile error:", profileError);
        toast.error(
          "Unable to load your profile. Please contact support."
        );
        return;
      }

      if (!profile) {
        toast.error("User profile not found.");
        return;
      }

      // ----------------------------------------
      // 6. Redirect according to deep-link or role
      // ----------------------------------------

      toast.success("MFA verification successful!");

      if (redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
        router.push(redirectTo);
        router.refresh();
        return;
      }

      switch (profile.role) {
        case "CLIENT":
          router.push("/portal");
          break;

        case "PRACTITIONER":
          router.push("/dashboard");
          break;

        case "ADMIN":
          router.push("/admin/dashboard");
          break;

        default:
          toast.error(
            "Invalid user role. Please contact support."
          );

          console.error("Unknown user role:", profile.role);
          break;
      }

      router.refresh();
    } catch (error) {
      console.error("MFA verification error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex w-full items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border bg-background p-6 shadow-md">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-primary">
            Two-Factor Authentication
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Enter the 6-digit code from your authenticator app.
          </p>
        </div>

        {/* MFA Form */}
        <form
          onSubmit={handleSubmit(handleVerify)}
          className="space-y-5"
        >
          <div className="space-y-2">
            <label
              htmlFor="mfa-code"
              className="block text-sm font-medium"
            >
              Authentication Code
            </label>

            <input
              id="mfa-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              disabled={loading}
              {...register("code", {
                onChange: (event) => {
                  const value = event.target.value
                    .replace(/\D/g, "")
                    .slice(0, 6);

                  setValue("code", value, {
                    shouldValidate: true,
                  });
                },
              })}
              className="
                w-full
                rounded-md
                border
                border-input
                bg-background
                px-3
                py-2
                text-center
                text-lg
                tracking-[0.4em]
                outline-none
                focus:ring-2
                focus:ring-primary
                disabled:opacity-50
              "
            />

            {errors.code && (
              <p className="text-sm text-destructive">
                {errors.code.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="
              w-full
              rounded-md
              bg-primary
              py-2
              font-medium
              text-primary-foreground
              transition
              hover:opacity-90
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            {loading ? "Verifying..." : "Verify"}
          </button>

          <p className="text-center text-sm text-muted-foreground">
            Open your authenticator app and enter the current
            verification code.
          </p>
        </form>
      </div>
    </section>
  );
}
