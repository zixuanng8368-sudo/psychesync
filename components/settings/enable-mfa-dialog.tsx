"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
// ✅ Fix 2: Added useWatch to the imports
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const verifySchema = z.object({
  code: z
    .string()
    .length(6, "Verification code must be exactly 6 digits.")
    .regex(/^\d+$/, "Verification code must contain only numbers."),
});

type VerifyFormValues = z.infer<typeof verifySchema>;

function generateUniqueSuffix() {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

export default function EnableMFADialog() {
  const router = useRouter();
  const supabase = createClient();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Initialize React Hook Form
  const form = useForm<VerifyFormValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: {
      code: "",
    },
  });
  const codeValue = useWatch({
    control: form.control,
    name: "code",
  });

  // 1. Begin TOTP Factor Enrollment
  async function handleStartEnrollment() {
    setLoading(true);
    try {
      const { data: existingFactors } = await supabase.auth.mfa.listFactors();
      if (existingFactors?.totp) {
        const unverifiedFactors = existingFactors.totp.filter(
       
          (f) => (f.status as string) === "unverified",
        );
        for (const factor of unverifiedFactors) {
          await supabase.auth.mfa.unenroll({ factorId: factor.id });
        }
      }

      // Step B: Create the new factor with a slightly unique name

      const uniqueSuffix = generateUniqueSuffix()

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `Authenticator App (${uniqueSuffix})`,
      });

      if (error) throw error;

      setFactorId(data.id);
      setQrCode(data.totp.qr_code);
      setSecret(data.totp.secret);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to initiate MFA setup.",
      );
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }

  // 2. Challenge & Verify 6-digit Code (Zod Validated)
  async function onSubmit(values: VerifyFormValues) {
    if (!factorId) {
      toast.error("Enrollment was not initialized properly.");
      return;
    }

    setVerifying(true);
    try {
      // Step A: Issue challenge
      const { data: challengeData, error: challengeError } =
        await supabase.auth.mfa.challenge({ factorId });

      if (challengeError) throw challengeError;

      // Step B: Verify challenge response
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code: values.code,
      });

      if (verifyError) throw verifyError;

      toast.success("Two-Factor Authentication enabled successfully!");
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Invalid code. Please try again.",
      );
      form.setError("code", {
        type: "manual",
        message: "Invalid code. Please try again.",
      });
    } finally {
      setVerifying(false);
    }
  }

  // 3. Clean up unverified factor & form on cancellation
  function handleOpenChange(isOpen: boolean) {
    // Open/Close the UI instantly for good UX
    setOpen(isOpen);

    if (isOpen) {
      // Wipe old state before starting
      setFactorId(null);
      setQrCode(null);
      setSecret(null);
      form.reset();

      handleStartEnrollment();
    } else {
      // Clean up in the background when closing
      if (factorId) {
        supabase.auth.mfa.unenroll({ factorId }).catch((err) => {
          console.error("Failed to unenroll factor:", err);
        });
      }
    }
  }

  const handleCopySecret = () => {
    if (!secret) return;
    navigator.clipboard.writeText(secret);
    setCopied(true);
    toast.success("Secret key copied to clipboard.");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <ShieldCheck className="h-4 w-4" />
          Enable 2FA
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Set Up Two-Factor Authentication</DialogTitle>
          <DialogDescription>
            Scan the QR code with your authenticator app (Google Authenticator,
            1Password, etc.).
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-10 gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Generating security credentials...
            </p>
          </div>
        ) : (
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            {/* QR Code Container */}
            <div className="flex flex-col items-center justify-center p-4 bg-muted/40 rounded-lg border">
              {qrCode ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrCode}
                  alt="MFA QR Code"
                  className="w-48 h-48 rounded bg-white p-2"
                />
              ) : (
                <div className="w-48 h-48 bg-muted rounded flex items-center justify-center text-xs text-muted-foreground">
                  QR Code Unavailable
                </div>
              )}
            </div>

            {/* Manual Secret Fallback */}
            {secret && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5" />
                  Or enter secret key manually
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={secret}
                    className="font-mono text-xs bg-muted/50 tracking-wider"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleCopySecret}
                    aria-label="Copy secret"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Zod + RHF Controlled Input */}
            <Controller
              name="code"
              control={form.control}
              render={({ field, fieldState }) => (
                <div className="space-y-2 pt-2">
                  <label htmlFor="totp-code" className="text-sm font-medium">
                    Enter 6-Digit Code
                  </label>
                  <Input
                    {...field}
                    id="totp-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="one-time-code"
                    placeholder="123456"
                    disabled={verifying}
                    // Strip non-numeric characters automatically for a better UX
                    onChange={(e) =>
                      field.onChange(e.target.value.replace(/\D/g, ""))
                    }
                    className="text-center tracking-widest text-lg font-mono"
                  />
                  {fieldState.error && (
                    <p className="text-sm text-destructive text-center mt-1">
                      {fieldState.error.message}
                    </p>
                  )}
                </div>
              )}
            />

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={verifying}
                onClick={() => handleOpenChange(false)}
              >
                Cancel
              </Button>
              {/* ✅ Fix 2: Changed from form.watch("code") to the useWatch codeValue */}
              <Button
                type="submit"
                disabled={verifying || codeValue.length !== 6}
              >
                {verifying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Verify & Activate
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
