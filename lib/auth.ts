import { forbidden, unauthorized } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export async function requireRole(
  allowedRoles: string[],
) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    unauthorized()
  }

  const { data: profile, error } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    unauthorized()
  }

  if (!allowedRoles.includes(profile.role)) {
    forbidden()
  }

  return {
    user,
    role: profile.role,
  };
}