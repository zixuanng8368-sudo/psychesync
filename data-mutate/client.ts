"use client";

import { createClient } from "@/lib/supabase/client";

export type MutationResult<T = void> = {
  success: boolean;
  data?: T;
  error: string | null;
};

export interface CreateWalkInClientInput {
  firstName: string;
  middleName?: string;
  lastName: string;
  phoneNumber: string;
  email?: string;
  identificationNumber?: string;
  gender?: string;
  maritalStatus?: string;
  race?: string;
  religion?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelationship?: string;
}

export interface UpdateClientProfileInput {
  identificationNumber?: string;
  gender?: string;
  dateOfBirth?: string;
  maritalStatus?: string;
  race?: string;
  religion?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelationship?: string;
}

/**
 * Creates an offline/walk-in client profile without an auth account.
 * Direct Supabase client insertion subject to PostgreSQL RLS policies.
 * No server actions or API routes used.
 */
export async function createWalkInClient(
  input: CreateWalkInClientInput,
): Promise<MutationResult<{ id: string }>> {
  try {
    const supabase = createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Authentication required." };
    }

    // Validate required fields
    if (!input.firstName?.trim() || !input.lastName?.trim()) {
      return {
        success: false,
        error: "First name and last name are required.",
      };
    }

    if (!input.phoneNumber?.trim()) {
      return {
        success: false,
        error: "Phone number is required for walk-in client records.",
      };
    }

    const clientId = crypto.randomUUID();

    // 1. Insert into user_profile (evaluated directly under Supabase RLS)
    const { error: userInsertError } = await supabase.from("user_profile").insert({
      id: clientId,
      user_id: null,
      first_name: input.firstName.trim(),
      middle_name: input.middleName?.trim() || null,
      last_name: input.lastName.trim(),
      phone_number: input.phoneNumber.trim(),
      email: input.email?.trim() || null,
      role: "CLIENT",
    });

    if (userInsertError) {
      console.error("Error creating walk-in user_profile:", userInsertError);
      return {
        success: false,
        error: userInsertError.message || "Failed to create client user profile.",
      };
    }

    // 2. Insert into client_profile (evaluated directly under Supabase RLS)
    const clientProfileId = crypto.randomUUID();
    const { error: profileInsertError } = await supabase
      .from("client_profile")
      .insert({
        id: clientProfileId,
        client_id: clientId,
        identification_number: input.identificationNumber?.trim() || null,
        gender: input.gender?.trim() || null,
        marital_status: input.maritalStatus?.trim() || null,
        race: input.race?.trim() || null,
        religion: input.religion?.trim() || null,
        emergency_contact_name: input.emergencyContactName?.trim() || null,
        emergency_contact_phone: input.emergencyContactPhone?.trim() || null,
        emergency_contact_relationship:
          input.emergencyContactRelationship?.trim() || null,
      });

    if (profileInsertError) {
      console.error("Error creating client_profile record:", profileInsertError);
      return {
        success: false,
        error: profileInsertError.message || "Failed to create client profile.",
      };
    }

    return {
      success: true,
      data: { id: clientId },
      error: null,
    };
  } catch (err: unknown) {
    console.error("Exception in createWalkInClient:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to register client.",
    };
  }
}

/**
 * Updates a client's demographic and emergency contact attributes in `client_profile`.
 * Direct Supabase client operation subject to PostgreSQL RLS policies.
 * No server actions or API routes used.
 */
export async function updateClientProfile(
  clientId: string,
  input: UpdateClientProfileInput,
): Promise<MutationResult> {
  try {
    const supabase = createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: "Authentication required." };
    }

    // Check if client_profile already exists for this client
    const { data: existingProfile } = await supabase
      .from("client_profile")
      .select("id")
      .eq("client_id", clientId)
      .maybeSingle();

    const payload = {
      identification_number: input.identificationNumber?.trim() || null,
      gender: input.gender?.trim() || null,
      dateOfBirth: input.dateOfBirth?.trim() || null,
      marital_status: input.maritalStatus?.trim() || null,
      race: input.race?.trim() || null,
      religion: input.religion?.trim() || null,
      emergency_contact_name: input.emergencyContactName?.trim() || null,
      emergency_contact_phone: input.emergencyContactPhone?.trim() || null,
      emergency_contact_relationship:
        input.emergencyContactRelationship?.trim() || null,
      updated_at: new Date().toISOString(),
    };

    if (existingProfile?.id) {
      const { error: updateError } = await supabase
        .from("client_profile")
        .update(payload)
        .eq("id", existingProfile.id);

      if (updateError) {
        console.error("Error updating client_profile:", updateError);
        return {
          success: false,
          error: updateError.message || "Failed to update client profile.",
        };
      }
    } else {
      // Insert new client_profile under RLS
      const { error: insertError } = await supabase
        .from("client_profile")
        .insert({
          id: crypto.randomUUID(),
          client_id: clientId,
          ...payload,
        });

      if (insertError) {
        console.error("Error inserting client_profile:", insertError);
        return {
          success: false,
          error: insertError.message || "Failed to create client profile.",
        };
      }
    }

    return {
      success: true,
      error: null,
    };
  } catch (err: unknown) {
    console.error("Exception in updateClientProfile:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update client profile.",
    };
  }
}
