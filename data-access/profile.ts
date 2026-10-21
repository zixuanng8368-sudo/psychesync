import "server-only";
import { createClient } from "@/lib/supabase/server";
import { unauthorized } from "next/navigation";
import { cache } from "react";

export type Profile = {
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string | null;
  image: string | null;
};

export const getCurrentUserProfile = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  // Check if the user have a valid session
  if (error || !data?.claims.sub) unauthorized();

  const { data: userProfile, error: profileError } = await supabase
    .from("user_profile")
    .select("first_name, middle_name, last_name, email, image")
    .eq("user_id", data.claims.sub)
    .single();

  if (profileError || !userProfile) return unauthorized();
  return userProfile;
});

export type UserProfileFields =
  | "first_name"
  | "last_name"
  | "middle_name"
  | "email"
  | "image";

export const getCurrentUserProfile1 = cache(
  async (
    firstField: UserProfileFields,
    ...otherFields: UserProfileFields[]
  ) => {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();

    if (error || !data) unauthorized();

    const selectedField = [firstField, ...otherFields].join(",");
    const { data: userProfile, error: profileError } = await supabase
      .from("user_profile")
      .select(selectedField)
      .eq("user_id", data.claims.sub)
      .single();

    if (profileError || !userProfile) unauthorized();

    return userProfile as unknown as Record<UserProfileFields, string>;
  },
);
