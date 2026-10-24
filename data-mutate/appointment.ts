"use client";

import { createClient } from "@/lib/supabase/client";

export type MutationResult = {
  success: boolean;
  error: string | null;
};

/**
 * Updates the clinical status of an appointment (e.g. COMPLETED, NO_SHOW, CANCEL).
 * Client-side mutation adhering to the project's data-mutate pattern without server actions.
 */
export async function updateAppointmentStatus(
  appointmentId: string,
  status: "CONFIRMED" | "COMPLETED" | "NO_SHOW" | "CANCEL",
): Promise<MutationResult> {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Authentication required." };
  }

  // Get current practitioner profile
  const { data: profile, error: profileError } = await supabase
    .from("user_profile")
    .select("id, role")
    .eq("user_id", user.id)
    .single();

  if (profileError || !profile || profile.role !== "PRACTITIONER") {
    return {
      success: false,
      error: "Only practitioners can update appointment clinical status.",
    };
  }

  const { error: updateError } = await supabase
    .from("appointment")
    .update({ appointment_status: status })
    .eq("id", appointmentId)
    .eq("practitioner_id", profile.id);

  if (updateError) {
    console.error("Failed to update appointment status:", updateError);
    return { success: false, error: updateError.message };
  }

  return { success: true, error: null };
}

/**
 * Updates the Google Meet / Telehealth URL for an appointment.
 */
export async function updateAppointmentMeetingUrl(
  appointmentId: string,
  meetingUrl: string,
): Promise<MutationResult> {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Authentication required." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("user_profile")
    .select("id, role")
    .eq("user_id", user.id)
    .single();

  if (profileError || !profile || profile.role !== "PRACTITIONER") {
    return {
      success: false,
      error: "Only practitioners can modify consultation meeting links.",
    };
  }

  const { error: updateError } = await supabase
    .from("appointment")
    .update({ google_meet_url: meetingUrl.trim() || null })
    .eq("id", appointmentId)
    .eq("practitioner_id", profile.id);

  if (updateError) {
    console.error("Failed to update appointment meeting link:", updateError);
    return { success: false, error: updateError.message };
  }

  return { success: true, error: null };
}
