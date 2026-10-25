"use client";

import { createClient } from "@/lib/supabase/client";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";
import PasswordInput from "./password-input";
import { useRouter, useSearchParams } from "next/navigation";

const LoginFormSchema = z.object({
  email: z.email("Enter a valid email address").trim(),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof LoginFormSchema>;

export default function LoginForm() {
  const [loading, setLoading] = useState<boolean>(false);

  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo");

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(LoginFormSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function handleLogin(values: LoginFormValues) {
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword(values);

      if (error) {
        switch (error.message) {
          case "Invalid login credentials":
            toast.error("Invalid email or password. Please try again.");
            break;

          case "Email not confirmed":
            toast.error(
              "Your email has not been verified. Please check your inbox.",
            );
            break;

          default:
            toast.error("Unable to login. Please try again later.");
        }

        return;
      }

      if (!data.user) {
        toast.error("Login failed. User information is missing.");
        return;
      }

      const { data: factors, error: factorError } =
        await supabase.auth.mfa.listFactors();

      if (factorError) {
        console.error("MFA factor error:", factorError);

        toast.error("Unable to check your MFA status. Please try again later.");

        return;
      }

      // Only a VERIFIED TOTP factor means MFA is enabled
      const hasVerifiedTotp = factors.totp.some(
        (factor) => factor.status === "verified",
      );

      const { data: aal, error: aalError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

      if (aalError) {
        console.error("AAL error:", aalError);

        toast.error(
          "Unable to verify your authentication status. Please try again.",
        );

        return;
      }

      if (hasVerifiedTotp && aal.currentLevel === "aal1") {
        const mfaUrl = redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
          ? `/auth/mfa?redirectTo=${encodeURIComponent(redirectTo)}`
          : "/auth/mfa";
        router.push(mfaUrl);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("user_profile")
        .select("role")
        .eq("user_id", data.user.id)
        .single();

      if (profileError) {
        toast.error("Unable to load your profile. Please contact support.");

        console.error(profileError);
        return;
      }

      if (!profile) {
        toast.error("User profile not found.");
        return;
      }

      toast.success("Login successful!");

      // If a valid safe redirect was provided, respect deep link
      if (redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
        router.push(redirectTo);
        router.refresh();
        return;
      }

      switch (profile.role) {
        case "CLIENT":
          router.push("/portal");
          break;

        case "ADMIN":
          router.push("/admin/dashboard");
          break;

        case "PRACTITIONER":
          router.push("/dashboard");
          break;

        default:
          toast.error("Invalid user role. Please contact support.");
          console.error("Unknown user role:", profile.role);
          break;
      }

      router.refresh();
    } catch (error) {
      console.error("Login error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setLoading(true);

    try {
      const callbackUrl = redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
        ? `${location.origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`
        : `${location.origin}/auth/callback`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) {
        toast.error(error.message || "Error logging in with Google");
      }
    } catch (error) {
      console.error("Google login error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex items-center justify-center bg-muted px-4">
      <div className="w-full max-w-md rounded-2xl border bg-background p-6 shadow-md">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-primary">
            Login Into Your Account
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Enter your email and password to continue.
          </p>
        </div>

        {/* Login Form */}
        <form
          id="login-form"
          onSubmit={form.handleSubmit(handleLogin)}
          className="space-y-5"
          noValidate
        >
          {/* Email */}
          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <label
                  htmlFor="login-form-email"
                  className="block text-md font-medium"
                >
                  Email Address
                </label>

                <input
                  {...field}
                  id="login-form-email"
                  type="email"
                  placeholder="name@example.com"
                  disabled={loading}
                  autoComplete="email"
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
                  <p className="text-sm text-red-600">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            )}
          />

          {/* Password */}
          <Controller
            name="password"
            control={form.control}
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <div className="flex justify-between">
                  <label
                    htmlFor="login-form-password"
                    className="block text-md font-medium"
                  >
                    Password
                  </label>

                  <Link
                    href="/auth/forgot-password"
                    className="text-sm text-blue-700 underline"
                  >
                    Forgot Password?
                  </Link>
                </div>

                <PasswordInput
                  id="login-form-password"
                  field={field}
                  disabled={loading}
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

          {/* Login Button */}
          <button
            type="submit"
            disabled={loading}
            className="
              w-full
              rounded-md
              bg-primary
              py-2
              font-medium
              text-primary-foreground
              transition
              hover:opacity-90
              disabled:opacity-50
            "
          >
            {loading ? "Signing In..." : "Login"}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-4">
            <div className="h-px flex-1 bg-border" />

            <span className="text-sm text-muted-foreground whitespace-nowrap">
              Or continue with
            </span>

            <div className="h-px flex-1 bg-border" />
          </div>

          {/* Google Login */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="
              flex
              w-full
              items-center
              justify-center
              gap-3
              rounded-md
              border
              border-input
              bg-background
              px-4
              py-2
              text-sm
              font-medium
              transition
              hover:bg-muted
              disabled:opacity-50
            "
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 48 48"
              className="h-5 w-5"
            >
              <path
                fill="#FFC107"
                d="M43.6 20.5H42V20H24v8h11.3C33.6 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12S17.4 12 24 12c3 0 5.7 1.1 7.8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"
              />

              <path
                fill="#FF3D00"
                d="M6.3 14.7l6.6 4.8C14.7 15.2 18.9 12 24 12c3 0 5.7 1.1 7.8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"
              />

              <path
                fill="#4CAF50"
                d="M24 44c5.2 0 10-2 13.5-5.2l-6.2-5.2c-2.1 1.6-4.6 2.4-7.3 2.4-5.2 0-9.6-3.3-11.2-8l-6.6 5.1C9.5 39.6 16.2 44 24 44z"
              />

              <path
                fill="#1976D2"
                d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.2-3.3 5.7-6 7.3l.1-.1 6.2 5.2C39.2 37 44 31.2 44 24c0-1.3-.1-2.3-.4-3.5z"
              />
            </svg>
            Continue with Google
          </button>

          {/* Sign Up */}
          <p className="text-sm text-center">
            Don&apos;t have an account?{" "}
            <Link href="/auth/sign-up" className="text-blue-700 underline">
              Sign Up Here!
            </Link>
          </p>
        </form>
      </div>
    </section>
  );
}
