"use client";
import { createClient } from "@/lib/supabase/client";
import { PasswordSchema } from "@/type/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";

const SignUpFormSchema = z
  .object({
    firstName: z.string().min(1, "First name is required").trim(),
    middleName: z.string().trim(),
    lastName: z.string().min(1, "Last name is required").trim(),
    email: z.email("Enter a valid email address").trim(),
    phoneNumber: z
      .string()
      .min(8, "Phone number is required.")
      .regex(
        /^[0-9+\-\s()]+$/,
        "Enter a valid phone number (e.g. +60123456789)."
      )
      .trim(),
    password: PasswordSchema,
    confirmPassword: PasswordSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type SignUpFormValues = z.infer<typeof SignUpFormSchema>;

export default function SignUpForm() {
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState<boolean>(false);

  const router = useRouter();
  const supabase = createClient();

  const SignUpForm = useForm<SignUpFormValues>({
    resolver: zodResolver(SignUpFormSchema),
    defaultValues: {
      firstName: "",
      middleName: "",
      lastName: "",
      email: "",
      phoneNumber: "",
      password: "",
      confirmPassword: "",
    },
  });

  async function handleSignUp(values: SignUpFormValues) {
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: {
            first_name: values.firstName,
            middle_name: values.middleName || null,
            last_name: values.lastName,
            phone_number: values.phoneNumber,
          },
        },
      });

      if (error) {
        console.error(error);
        toast.error(error.message);
        return;
      }

      if (data.session) {
        toast.success("Account created successfully!");
        router.push("/portal");
        router.refresh();
        return;
      }

      if (data.user?.identities && data.user.identities.length === 0) {
        toast.info("An account with this email already exists. Please log in.");
        router.push("/auth/login");
        return;
      }

      toast.success("Account created! Please check your email to verify your account.");
      router.push("/auth/login");
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex items-center justify-center bg-muted px-4">
      <div className="w-full max-w-md rounded-2xl border bg-background p-6 shadow-md">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-primary">Create an Account</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Create an account to use our services.
          </p>
        </div>

        {/* Form */}
        <form
          id="sign-up-form"
          onSubmit={SignUpForm.handleSubmit(handleSignUp)}
          className="space-y-5"
          noValidate
        >
          {/* First Name */}
          <Controller
            name="firstName"
            control={SignUpForm.control}
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <label
                  htmlFor="sign-up-form-first-name"
                  className="block text-md font-medium"
                >
                  First Name
                </label>
                <input
                  {...field}
                  id="sign-up-form-first-name"
                  type="text"
                  disabled={loading}
                  autoComplete="given-name"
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

          {/* Middle Name */}
          <Controller
            name="middleName"
            control={SignUpForm.control}
            render={({ field }) => (
              <div className="space-y-2">
                <label
                  htmlFor="sign-up-form-middle-name"
                  className="block text-md font-medium"
                >
                  Middle Name
                </label>
                <input
                  {...field}
                  id="sign-up-form-middle-name"
                  type="text"
                  disabled={loading}
                  autoComplete="additional-name"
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
              </div>
            )}
          />

          {/* Last Name */}
          <Controller
            name="lastName"
            control={SignUpForm.control}
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <label
                  htmlFor="sign-up-form-last-name"
                  className="block text-md font-medium"
                >
                  Last Name
                </label>
                <input
                  {...field}
                  id="sign-up-form-last-name"
                  type="text"
                  disabled={loading}
                  autoComplete="family-name"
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

          {/* Email */}
          <Controller
            name="email"
            control={SignUpForm.control}
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <label
                  htmlFor="sign-up-form-email"
                  className="block text-md font-medium"
                >
                  Email Address
                </label>

                <input
                  {...field}
                  id="sign-up-form-email"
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
                  <p className="text-sm text-destructive">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            )}
          />

          {/* Phone Number */}
          <Controller
            name="phoneNumber"
            control={SignUpForm.control}
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <label
                  htmlFor="sign-up-form-phone"
                  className="block text-md font-medium"
                >
                  Phone Number
                </label>
                <input
                  {...field}
                  id="sign-up-form-phone"
                  type="tel"
                  placeholder="+60 12-345 6789"
                  disabled={loading}
                  autoComplete="tel"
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

          {/* Password */}
          <Controller
            name="password"
            control={SignUpForm.control}
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <label
                  htmlFor="sign-up-form-password"
                  className="block text-md font-medium"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    {...field}
                    id="sign-up-form-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    disabled={loading}
                    autoComplete="new-password"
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
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-3 flex items-center justify-center text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>

                {fieldState.error && (
                  <p className="text-sm text-destructive">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            )}
          />

          {/* Confirm Password */}
          <Controller
            name="confirmPassword"
            control={SignUpForm.control}
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <label
                  htmlFor="sign-up-form-confirm-password"
                  className="block text-md font-medium"
                >
                  Re-enter your password
                </label>
                <div className="relative">
                  <input
                    {...field}
                    id="sign-up-form-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter your password"
                    disabled={loading}
                    autoComplete="new-password"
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
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-3 flex items-center justify-center text-muted-foreground hover:text-foreground"
                  >
                    {showConfirmPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>

                {fieldState.error && (
                  <p className="text-sm text-destructive">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            )}
          />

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
            {loading ? "Creating account..." : "Sign Up"}
          </button>

          <p className="text-sm text-center">
            Already have an account?{" "}
            <Link href="/auth/login" className="text-blue-700 underline">
              Login Here!
            </Link>
          </p>
        </form>
      </div>
    </section>
  );
}
