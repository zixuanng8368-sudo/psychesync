import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cache } from "react";
import { ClientListItem } from "@/type/clients";

export type ClientDetail = {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string | null;
  image: string | null;
  phone_number: string | null;
  created_at: string;
  client_profile?: {
    id: string;
    gender?: string | null;
    marital_status?: string | null;
    race?: string | null;
    religion?: string | null;
    emergency_name?: string | null;
    emergency_contact?: string | null;
    emergency_relationship?: string | null;
  }[] | null;
};

export const getClients = cache(
  async (): Promise<{ data: ClientListItem[] | null; error: Error | null }> => {
    await requireRole(["PRACTITIONER", "ADMIN"]);

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("user_profile")
      .select(
        "id, first_name, middle_name, last_name, email, image, phone_number, created_at",
      )
      .eq("role", "CLIENT")
      .order("created_at", { ascending: false });

    return {
      data,
      error,
    };
  },
);

export const getClientDetailById = cache(
  async (
    clientId: string,
  ): Promise<{ data: ClientDetail | null; error: Error | null }> => {
    try {
      await requireRole(["PRACTITIONER", "ADMIN"]);
      const supabase = await createClient();

      const { data, error } = await supabase
        .from("user_profile")
        .select(
          `
          id,
          first_name,
          middle_name,
          last_name,
          email,
          image,
          phone_number,
          created_at,
          client_profile:client_profile!client_profile_client_id_fkey (*)
        `,
        )
        .eq("id", clientId)
        .eq("role", "CLIENT")
        .maybeSingle();

      if (error) {
        return { data: null, error: new Error(error.message) };
      }

      return { data: (data as unknown as ClientDetail) || null, error: null };
    } catch (err: unknown) {
      return {
        data: null,
        error:
          err instanceof Error
            ? err
            : new Error("Failed to load client details."),
      };
    }
  },
);
