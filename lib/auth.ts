import "server-only";
import { cache } from "react";

import { forbidden, redirect, unauthorized } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type UserRole = "CLIENT" | "PRACTITIONER" | "ADMIN";

const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    unauthorized();
  }

  const [
    { data: profile, error: profileError },
    { data: aal, error: aalError },
    { data: factors, error: factorsError },
  ] = await Promise.all([
    supabase
      .from("user_profile")
      .select("id, role")
      .eq("user_id", user.id)
      .single(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);

  if (profileError || !profile) {
    unauthorized();
  }

  if (aalError || !aal) {
    unauthorized();
  }

  if (factorsError || !factors) {
    unauthorized();
  }

  const hasVerifiedTotp = factors.totp.some(
    (factor) => factor.status === "verified",
  );

  return {
    user,
    role: profile.role as UserRole,
    userProfileId: profile.id,
    currentAAL: aal.currentLevel,
    hasVerifiedTotp,
  };
});

export const requireRole = cache(async (allowedRoles: UserRole[]) => {
  const currentUser = await getCurrentUser();

  // If MFA is enabled, the user must complete MFA
  // before accessing any protected part of the system.
  if (currentUser.hasVerifiedTotp && currentUser.currentAAL !== "aal2") {
    redirect("/auth/mfa");
  }

  // Check role after authentication and MFA requirements.
  if (!allowedRoles.includes(currentUser.role)) {
    forbidden();
  }

  return currentUser;
});

export const getOptionalUser = cache(async () => {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return null;
    }

    const { data: profile } = await supabase
      .from("user_profile")
      .select("id, role")
      .eq("user_id", user.id)
      .maybeSingle();

    return {
      user,
      role: (profile?.role as UserRole) || null,
      userProfileId: profile?.id || null,
    };
  } catch {
    return null;
  }
});
