"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth";

interface CreatePractitionerInput {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  password: string;
  qualification: string;
  specialization: string;
  licenseNumber: string;
  bio: string;
}

export async function createPractitioner(
  values: CreatePractitionerInput,
) {
  // Only an administrator can create practitioner accounts.
  await requireRole(["ADMIN"]);

  const supabaseAdmin = createAdminClient();

  /*
   * Step 1:
   * Create the Supabase Auth account.
   *
   * auth.users.id will be stored in
   * user_profile.user_id by the handle_new_user trigger.
   *
   * user_profile.id is a separate UUID generated
   * by the user_profile table.
   */
  const { data: authData, error: authError } =
    await supabaseAdmin.auth.admin.createUser({
      email: values.email,
      password: values.password,
      email_confirm: true,

      user_metadata: {
        first_name: values.firstName,
        middle_name: values.middleName,
        last_name: values.lastName,
        image: null,
      },
    });

  if (authError) {
    if (authError.code === "email_exists") {
      return {
        success: false,
        message: "An account with this email already exists.",
      };
    }

    return {
      success: false,
      message: authError.message,
    };
  }

  const authUserId = authData.user.id;

  /*
   * Step 2:
   * Find the user_profile created by handle_new_user.
   *
   * user_profile.user_id stores auth.users.id.
   */
  const { data: userProfile, error: userProfileError } =
    await supabaseAdmin
      .from("user_profile")
      .select("id, role")
      .eq("user_id", authUserId)
      .single();

  if (userProfileError || !userProfile) {
    /*
     * Auth account was created, but the corresponding
     * user_profile could not be found.
     *
     * Remove the Auth account to avoid leaving
     * an incomplete practitioner account.
     */
    await supabaseAdmin.auth.admin.deleteUser(authUserId);

    return {
      success: false,
      message: "Failed to create the practitioner user profile.",
    };
  }

  /*
   * The role should come from user_profile, not
   * auth.users user metadata.
   *
   * If your handle_new_user trigger creates every
   * new account as CLIENT, we need to change the
   * role to PRACTITIONER here.
   */
  if (userProfile.role !== "PRACTITIONER") {
    const { error: roleError } = await supabaseAdmin
      .from("user_profile")
      .update({
        role: "PRACTITIONER",
      })
      .eq("id", userProfile.id);

    if (roleError) {
      await supabaseAdmin.auth.admin.deleteUser(authUserId);

      return {
        success: false,
        message: "Failed to assign the practitioner role.",
      };
    }
  }

  const userProfileId = userProfile.id;

  /*
   * Step 3:
   * Create the practitioner's professional profile.
   *
   * practitioner_profile.practitioner_id references
   * user_profile.id, NOT auth.users.id.
   */
  const { error: profileError } = await supabaseAdmin
    .from("practitioner_profile")
    .insert({
      practitioner_id: userProfileId,
      qualification: values.qualification || null,
      specialization: values.specialization || null,
      license_number: values.licenseNumber || null,
      bio: values.bio || null,
    });

  if (profileError) {
    /*
     * Deleting the Auth user will cascade through:
     *
     * auth.users
     *     ↓
     * user_profile
     *     ↓
     * practitioner_profile
     */
    await supabaseAdmin.auth.admin.deleteUser(authUserId);

    return {
      success: false,
      message: "Failed to create the practitioner profile.",
    };
  }

  return {
    success: true,
    message: "Practitioner created successfully.",
  };
}

export async function deletePractitioner(practitionerId: string) {
  // Only an administrator can delete practitioner accounts.
  await requireRole(["ADMIN"]);

  const supabaseAdmin = createAdminClient();

  /*
   * practitionerId is expected to be user_profile.id.
   *
   * Supabase Auth deletion requires auth.users.id.
   *
   * Therefore:
   *
   * user_profile.id
   *     ↓
   * user_profile.user_id
   *     ↓
   * auth.users.id
   */
  const { data: userProfile, error: userProfileError } =
    await supabaseAdmin
      .from("user_profile")
      .select("user_id, role")
      .eq("id", practitionerId)
      .single();

  if (userProfileError || !userProfile?.user_id) {
    return {
      success: false,
      message:
        "Unable to find the practitioner's authentication account.",
    };
  }

  if (userProfile.role !== "PRACTITIONER") {
    return {
      success: false,
      message: "The selected user is not a practitioner.",
    };
  }

  const authUserId = userProfile.user_id;

  /*
   * Delete the Auth user.
   *
   * auth.users.id
   *     ↓ ON DELETE CASCADE
   * user_profile.user_id
   *
   * Then:
   *
   * user_profile.id
   *     ↓ ON DELETE CASCADE
   * practitioner_profile.practitioner_id
   */
  const { error: authError } =
    await supabaseAdmin.auth.admin.deleteUser(authUserId);

  if (authError) {
    return {
      success: false,
      message: `Unable to delete practitioner: ${authError.message}`,
    };
  }

  return {
    success: true,
    message: "Practitioner deleted successfully.",
  };
}

