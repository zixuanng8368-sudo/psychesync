import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

export interface CreatePractitionerPayload {
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  password: string;
  qualification?: string;
  specialization?: string;
  licenseNumber?: string;
  bio?: string;
  serviceIds?: string[];
}

export interface UpdatePractitionerPayload {
  id: string; // user_profile.id
  firstName: string;
  middleName?: string;
  lastName: string;
  phoneNumber?: string;
  qualification?: string;
  specialization?: string;
  licenseNumber?: string;
  bio?: string;
  serviceIds?: string[];
}

export interface MutationResponse<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Creates a practitioner account, profile, and initial service links.
 * Strictly server-only: uses Supabase Admin API and requires ADMIN role.
 */
export async function createPractitionerAccount(
  values: CreatePractitionerPayload,
): Promise<MutationResponse<{ id: string }>> {
  await requireRole(["ADMIN"]);
  const supabaseAdmin = createAdminClient();

  // 1. Create Supabase Auth user
  const { data: authData, error: authError } =
    await supabaseAdmin.auth.admin.createUser({
      email: values.email.trim(),
      password: values.password,
      email_confirm: true,
      user_metadata: {
        first_name: values.firstName.trim(),
        middle_name: values.middleName?.trim() || null,
        last_name: values.lastName.trim(),
        phone_number: values.phoneNumber?.trim() || null,
        image: null,
      },
    });

  if (authError) {
    if (authError.code === "email_exists") {
      return {
        success: false,
        error: "An account with this email address already exists.",
      };
    }
    return { success: false, error: authError.message };
  }

  const authUserId = authData.user.id;

  // 2. Fetch created user_profile
  const { data: userProfile, error: profileFetchError } = await supabaseAdmin
    .from("user_profile")
    .select("id, role")
    .eq("user_id", authUserId)
    .single();

  if (profileFetchError || !userProfile) {
    await supabaseAdmin.auth.admin.deleteUser(authUserId);
    return {
      success: false,
      error: "Failed to initialize the practitioner profile record.",
    };
  }

  // 3. Set role to PRACTITIONER and update phone_number
  const { error: updateProfileError } = await supabaseAdmin
    .from("user_profile")
    .update({
      role: "PRACTITIONER",
      phone_number: values.phoneNumber?.trim() || null,
    })
    .eq("id", userProfile.id);

  if (updateProfileError) {
    await supabaseAdmin.auth.admin.deleteUser(authUserId);
    return {
      success: false,
      error: "Failed to assign the practitioner role.",
    };
  }

  const userProfileId = userProfile.id;

  // 4. Create practitioner_profile
  const { error: practitionerProfileError } = await supabaseAdmin
    .from("practitioner_profile")
    .insert({
      practitioner_id: userProfileId,
      qualification: values.qualification?.trim() || null,
      specialization: values.specialization?.trim() || null,
      license_number: values.licenseNumber?.trim() || null,
      bio: values.bio?.trim() || null,
    });

  if (practitionerProfileError) {
    await supabaseAdmin.auth.admin.deleteUser(authUserId);
    return {
      success: false,
      error: "Failed to create practitioner clinical credentials.",
    };
  }

  // 5. Associate initial services
  if (values.serviceIds && values.serviceIds.length > 0) {
    const serviceRecords = values.serviceIds.map((sId) => ({
      practitioner_id: userProfileId,
      service_id: sId,
    }));

    const { error: serviceLinkError } = await supabaseAdmin
      .from("practitioner_service")
      .insert(serviceRecords);

    if (serviceLinkError) {
      console.warn("Failed to link initial services:", serviceLinkError);
    }
  }

  return { success: true, data: { id: userProfileId } };
}

/**
 * Updates a practitioner's profile, credentials, and authorized services.
 * Strictly server-only: requires ADMIN role.
 */
export async function updatePractitionerProfile(
  input: UpdatePractitionerPayload,
): Promise<MutationResponse> {
  await requireRole(["ADMIN"]);
  const supabaseAdmin = createAdminClient();

  // 1. Update user_profile
  const { error: userError } = await supabaseAdmin
    .from("user_profile")
    .update({
      first_name: input.firstName.trim(),
      middle_name: input.middleName?.trim() || null,
      last_name: input.lastName.trim(),
      phone_number: input.phoneNumber?.trim() || null,
    })
    .eq("id", input.id);

  if (userError) {
    return {
      success: false,
      error: `Failed to update personal information: ${userError.message}`,
    };
  }

  // 2. Update practitioner_profile
  const { error: profileError } = await supabaseAdmin
    .from("practitioner_profile")
    .update({
      qualification: input.qualification?.trim() || null,
      specialization: input.specialization?.trim() || null,
      license_number: input.licenseNumber?.trim() || null,
      bio: input.bio?.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq("practitioner_id", input.id);

  if (profileError) {
    return {
      success: false,
      error: `Failed to update clinical credentials: ${profileError.message}`,
    };
  }

  // 3. Sync practitioner_service mappings if provided
  if (input.serviceIds !== undefined) {
    const { error: deleteError } = await supabaseAdmin
      .from("practitioner_service")
      .delete()
      .eq("practitioner_id", input.id);

    if (deleteError) {
      return {
        success: false,
        error: `Failed to update service mappings: ${deleteError.message}`,
      };
    }

    if (input.serviceIds.length > 0) {
      const recordsToInsert = input.serviceIds.map((serviceId) => ({
        practitioner_id: input.id,
        service_id: serviceId,
      }));

      const { error: insertError } = await supabaseAdmin
        .from("practitioner_service")
        .insert(recordsToInsert);

      if (insertError) {
        return {
          success: false,
          error: `Failed to assign services: ${insertError.message}`,
        };
      }
    }
  }

  return { success: true };
}

/**
 * Checks safety preconditions before practitioner deletion.
 * Strictly server-only.
 */
export async function checkPractitionerDeletionSafety(
  practitionerId: string,
): Promise<{ canDelete: boolean; message?: string }> {
  await requireRole(["ADMIN"]);
  const supabaseAdmin = createAdminClient();

  // Check open cases
  const { count: openCasesCount, error: caseError } = await supabaseAdmin
    .from("case")
    .select("*", { count: "exact", head: true })
    .eq("practitioner_id", practitionerId)
    .eq("case_status", "OPEN");

  if (!caseError && openCasesCount && openCasesCount > 0) {
    return {
      canDelete: false,
      message: `Cannot delete practitioner: ${openCasesCount} active open counselling case(s) are currently assigned to them. Please reassign or close these cases first.`,
    };
  }

  // Check upcoming confirmed appointments
  const today = new Date().toISOString().split("T")[0];
  const { count: upcomingCount, error: apptError } = await supabaseAdmin
    .from("appointment")
    .select("*", { count: "exact", head: true })
    .eq("practitioner_id", practitionerId)
    .eq("appointment_status", "CONFIRMED")
    .gte("session_date", today);

  if (!apptError && upcomingCount && upcomingCount > 0) {
    return {
      canDelete: false,
      message: `Cannot delete practitioner: ${upcomingCount} upcoming confirmed appointment(s) are scheduled with them. Please reschedule or cancel them first.`,
    };
  }

  return { canDelete: true };
}

/**
 * Safely removes a practitioner account and Auth credentials.
 * Strictly server-only: requires ADMIN role.
 */
export async function deletePractitionerAccount(
  practitionerId: string,
): Promise<MutationResponse> {
  await requireRole(["ADMIN"]);
  const supabaseAdmin = createAdminClient();

  // Safety pre-check
  const safety = await checkPractitionerDeletionSafety(practitionerId);
  if (!safety.canDelete) {
    return { success: false, error: safety.message };
  }

  // Get Auth user ID
  const { data: userProfile, error: profileError } = await supabaseAdmin
    .from("user_profile")
    .select("user_id, role")
    .eq("id", practitionerId)
    .single();

  if (profileError || !userProfile?.user_id) {
    return {
      success: false,
      error: "Unable to find practitioner authentication account.",
    };
  }

  if (userProfile.role !== "PRACTITIONER") {
    return {
      success: false,
      error: "The selected account is not a practitioner.",
    };
  }

  const authUserId = userProfile.user_id;

  // Deleting the auth user cascades to user_profile and practitioner_profile
  const { error: authError } =
    await supabaseAdmin.auth.admin.deleteUser(authUserId);

  if (authError) {
    return {
      success: false,
      error: `Failed to remove authentication credentials: ${authError.message}`,
    };
  }

  return { success: true };
}

export interface UpdateMyPractitionerProfileInput {
  qualification?: string;
  specialization?: string;
  license_number?: string;
  bio?: string;
}

/**
 * Allows the authenticated practitioner to update their own clinical credentials and bio.
 */
export async function updateMyPractitionerProfile(
  input: UpdateMyPractitionerProfileInput,
): Promise<MutationResponse> {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("practitioner_profile")
    .update({
      qualification: input.qualification?.trim() || null,
      specialization: input.specialization?.trim() || null,
      license_number: input.license_number?.trim() || null,
      bio: input.bio?.trim() || null,
    })
    .eq("practitioner_id", userProfileId);

  if (error) {
    return {
      success: false,
      error: `Failed to update clinical credentials: ${error.message}`,
    };
  }

  return { success: true };
}
