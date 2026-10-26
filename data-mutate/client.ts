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
  maritalStatus?: string;
  race?: string;
  religion?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelationship?: string;
}

/**
 * Creates an offline/walk-in client profile without requiring an auth account.
 * Client record is inserted into `user_profile` (user_id = null) and `client_profile`.
 */
export async function createWalkInClient(
  input: CreateWalkInClientInput,
): Promise<MutationResult<{ id: string }>> {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Authentication required." };
  }

  // Verify the actor has practitioner or admin privileges
  const { data: profile, error: profileError } = await supabase
    .from("user_profile")
    .select("id, role")
    .eq("user_id", user.id)
    .single();

  if (
    profileError ||
    !profile ||
    (profile.role !== "PRACTITIONER" && profile.role !== "ADMIN")
  ) {
    return {
      success: false,
      error: "Only practitioners or administrators can register walk-in clients.",
    };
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
      error: "Phone number is required for walk-in client registration.",
    };
  }

  const clientId = crypto.randomUUID();

  // 1. Insert into user_profile with user_id = null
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

  // 2. Insert into client_profile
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
    // User profile was created, but log error
  }

  return {
    success: true,
    data: { id: clientId },
    error: null,
  };
}

/**
 * Updates a client's demographic and emergency contact attributes in `client_profile`.
 */
export async function updateClientProfile(
  clientId: string,
  input: UpdateClientProfileInput,
): Promise<MutationResult> {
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
    // Insert new client_profile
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
}
