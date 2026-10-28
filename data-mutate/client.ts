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
  email: string;
  identificationNumber?: string;
  gender?: string;
  maritalStatus?: string;
  race?: string;
  religion?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelationship?: string;
}

export interface UpdateClientContactInput {
  firstName: string;
  middleName?: string | null;
  lastName: string;
  phoneNumber: string;
  email: string;
}

export interface UpdateClientProfileInput {
  identificationNumber?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  maritalStatus?: string | null;
  race?: string | null;
  religion?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  emergencyContactRelationship?: string | null;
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

    if (!input.email?.trim()) {
      return {
        success: false,
        error: "Email address is required for walk-in client records.",
      };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(input.email.trim())) {
      return {
        success: false,
        error: "Please enter a valid email address.",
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
      email: input.email.trim().toLowerCase(),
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
 * Updates a client's basic identity and contact details in `user_profile`.
 * Direct Supabase client operation subject to PostgreSQL RLS policies.
 */
export async function updateClientContact(
  clientId: string,
  input: UpdateClientContactInput,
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

    if (!input.firstName?.trim() || !input.lastName?.trim()) {
      return {
        success: false,
        error: "First name and last name are required.",
      };
    }

    if (!input.phoneNumber?.trim()) {
      return {
        success: false,
        error: "Phone number is required.",
      };
    }

    if (!input.email?.trim()) {
      return {
        success: false,
        error: "Email address is required.",
      };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(input.email.trim())) {
      return {
        success: false,
        error: "Please enter a valid email address.",
      };
    }

    const { error: updateError } = await supabase
      .from("user_profile")
      .update({
        first_name: input.firstName.trim(),
        middle_name: input.middleName?.trim() || null,
        last_name: input.lastName.trim(),
        phone_number: input.phoneNumber.trim(),
        email: input.email.trim().toLowerCase(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", clientId);

    if (updateError) {
      console.error("Error updating user_profile:", updateError);
      return {
        success: false,
        error: updateError.message || "Failed to update client contact details.",
      };
    }

    return { success: true, error: null };
  } catch (err: unknown) {
    console.error("Exception in updateClientContact:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update client contact details.",
    };
  }
}

/**
 * Updates a client's demographic and emergency contact attributes in `client_profile`.
 * Direct Supabase client operation subject to PostgreSQL RLS policies.
 * No server actions or API routes used.
 * Preserves untouched fields during partial updates.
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

    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (input.identificationNumber !== undefined) {
      payload.identification_number = input.identificationNumber?.trim() || null;
    }
    if (input.gender !== undefined) {
      payload.gender = input.gender?.trim() || null;
    }
    if (input.dateOfBirth !== undefined) {
      payload.dateOfBirth = input.dateOfBirth?.trim() || null;
    }
    if (input.maritalStatus !== undefined) {
      payload.marital_status = input.maritalStatus?.trim() || null;
    }
    if (input.race !== undefined) {
      payload.race = input.race?.trim() || null;
    }
    if (input.religion !== undefined) {
      payload.religion = input.religion?.trim() || null;
    }
    if (input.emergencyContactName !== undefined) {
      payload.emergency_contact_name = input.emergencyContactName?.trim() || null;
    }
    if (input.emergencyContactPhone !== undefined) {
      payload.emergency_contact_phone = input.emergencyContactPhone?.trim() || null;
    }
    if (input.emergencyContactRelationship !== undefined) {
      payload.emergency_contact_relationship =
        input.emergencyContactRelationship?.trim() || null;
    }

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
