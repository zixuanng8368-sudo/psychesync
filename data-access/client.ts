import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cache } from "react";
import { ClientListItem } from "@/type/clients";

export const getClients = cache(
  async (): Promise<{ data: ClientListItem[] | null; error: Error | null }> => {
    await requireRole(["PRACTITIONER"]);

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("user_profile")
      .select(
        "id, first_name, middle_name, last_name, email, image, phone_number, created_at",
      )
      .eq("role", "CLIENT");
    return {
      data,
      error,
    };
  },
);
