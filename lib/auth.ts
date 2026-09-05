import { cache } from "react";
import { forbidden, unauthorized } from "next/navigation";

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

  const { data: profile, error } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    unauthorized();
  }

  return {
    user,
    role: profile.role as UserRole,
  };
});

export async function requireRole(allowedRoles: UserRole[]) {
  const currentUser = await getCurrentUser();

  if (!allowedRoles.includes(currentUser.role)) {
    forbidden();
  }

  return currentUser;
}

// import { forbidden, unauthorized } from "next/navigation";
// import { createClient } from "@/lib/supabase/server";

// export async function requireRole(allowedRoles: string[]) {
//   const supabase = await createClient();

//   const {
//     data: { user },
//   } = await supabase.auth.getUser();

//   if (!user) {
//     unauthorized();
//   }

//   const { data: profile, error } = await supabase
//     .from("users")
//     .select("role")
//     .eq("id", user.id)
//     .single();

//   if (error || !profile) {
//     unauthorized();
//   }

//   if (!allowedRoles.includes(profile.role)) {
//     forbidden();
//   }

//   return {
//     user,
//     role: profile.role,
//   };
// }
