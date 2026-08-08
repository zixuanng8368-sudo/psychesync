"use server";

import { createAdminClient } from "@/utils/supabase/admin";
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
   * The Auth user ID will also become
   * public.users.id through your trigger.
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
        role: "PRACTITIONER",
      },
    });

  if (authError) {
    console.error("Create practitioner Auth error:", authError);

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

  const userId = authData.user.id;

  /*
   * Step 2:
   * handle_new_user should already have created
   * public.users using the same UUID.
   */

  /*
   * Step 3:
   * Create the practitioner's professional profile.
   */
  const { error: profileError } = await supabaseAdmin
    .from("practitioner_profile")
    .insert({
      practitioner_id: userId,
      qualification: values.qualification || null,
      specialization: values.specialization || null,
      license_number: values.licenseNumber || null,
      bio: values.bio || null,
    });

  if (profileError) {
    console.error(
      "Create practitioner profile error:",
      profileError,
    );

    /*
     * The Auth account was already created.
     * Remove it so we don't leave an incomplete
     * practitioner account behind.
     */
    await supabaseAdmin.auth.admin.deleteUser(userId);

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
  /*
   * Only administrators are allowed to delete practitioners.
   */
  await requireRole(["ADMIN"]);

  const supabaseAdmin = createAdminClient();


  /*
   * Delete the Auth user.
   *
   * public.users.id is the same UUID as auth.users.id.
   *
   * If your database has ON DELETE CASCADE relationships,
   * deleting the Auth user will also remove the related
   * public.users and practitioner_profile records.
   */
  console.log("[2] Deleting Supabase Auth user...");

  const { error: authError } =
    await supabaseAdmin.auth.admin.deleteUser(practitionerId);

  if (authError) {
    console.error(
      "[2] Delete practitioner Auth error:",
      authError,
    );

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
