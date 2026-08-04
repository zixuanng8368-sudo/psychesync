import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export async function requireRole(
  allowedRoles: string[],
) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: profile, error } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    redirect("/auth/login");
  }

  if (!allowedRoles.includes(profile.role)) {
    redirect("/");
  }

  return {
    user,
    role: profile.role,
  };
}