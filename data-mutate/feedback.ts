import "server-only";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { createInAppNotificationServer } from "@/data-access/notification";
import { NotificationType } from "@/type/notification";
import { formatFullName } from "@/util/formatter";

export type FeedbackMutationResult = {
  success: boolean;
  error: string | null;
};

/**
 * Submits client feedback and 1-5 star rating for a COMPLETED session.
 */
export async function submitAppointmentFeedback({
  appointmentId,
  rating,
  feedbackText,
}: {
  appointmentId: string;
  rating: number;
  feedbackText?: string | null;
}): Promise<FeedbackMutationResult> {
  if (rating < 1 || rating > 5) {
    return { success: false, error: "Rating must be between 1 and 5 stars." };
  }

  const { userProfileId } = await requireRole(["CLIENT"]);
  const supabase = await createClient();

  const { data: appt, error: apptError } = await supabase
    .from("appointment")
    .select("id, client_id, practitioner_id, appointment_status")
    .eq("id", appointmentId)
    .single();

  if (apptError || !appt) {
    return { success: false, error: "Appointment not found." };
  }

  if (appt.client_id !== userProfileId) {
    return {
      success: false,
      error: "You are not authorized to submit feedback for this session.",
    };
  }

  if (appt.appointment_status !== "COMPLETED") {
    return {
      success: false,
      error: "Feedback can only be provided for completed appointments.",
    };
  }

  const { data: existingFeedback } = await supabase
    .from("appointment_feedback")
    .select("id")
    .eq("appointment_id", appointmentId)
    .maybeSingle();

  if (existingFeedback) {
    return {
      success: false,
      error: "Feedback has already been submitted for this session.",
    };
  }

  const { error: insertError } = await supabase
    .from("appointment_feedback")
    .insert({
      appointment_id: appointmentId,
      client_id: userProfileId,
      practitioner_id: appt.practitioner_id,
      rating,
      feedback_text: feedbackText?.trim() || null,
    });

  if (insertError) {
    console.error("Failed to submit feedback:", insertError);
    return { success: false, error: insertError.message };
  }

  try {
    if (appt.practitioner_id) {
      const { data: profile } = await supabase
        .from("user_profile")
        .select("first_name, middle_name, last_name")
        .eq("id", userProfileId)
        .maybeSingle();

      const clientName =
        formatFullName(
          profile?.first_name,
          profile?.middle_name,
          profile?.last_name,
        ) || "Client";

      const stars = "★".repeat(rating);
      const feedbackSnippet = feedbackText?.trim()
        ? ` "${feedbackText.trim().slice(0, 80)}${feedbackText.trim().length > 80 ? "..." : ""}"`
        : "";

      await createInAppNotificationServer({
        userId: appt.practitioner_id,
        title: "New Session Feedback Received",
        message: `${clientName} provided a ${rating}-star rating (${stars}) for their consultation session.${feedbackSnippet}`,
        notificationType: NotificationType.APPOINTMENT,
        link: `/dashboard/appointment/${appointmentId}`,
      });
    }
  } catch (notifErr) {
    console.warn("Failed to dispatch feedback notification to practitioner:", notifErr);
  }

  return { success: true, error: null };
}

/**
 * Updates existing client feedback for a COMPLETED session.
 */
export async function updateAppointmentFeedback({
  appointmentId,
  rating,
  feedbackText,
}: {
  appointmentId: string;
  rating: number;
  feedbackText?: string | null;
}): Promise<FeedbackMutationResult> {
  if (rating < 1 || rating > 5) {
    return { success: false, error: "Rating must be between 1 and 5 stars." };
  }

  const { userProfileId } = await requireRole(["CLIENT"]);
  const supabase = await createClient();

  const { data: existing, error: fetchError } = await supabase
    .from("appointment_feedback")
    .select("id, client_id")
    .eq("appointment_id", appointmentId)
    .maybeSingle();

  if (fetchError || !existing) {
    return { success: false, error: "Feedback record not found." };
  }

  if (existing.client_id !== userProfileId) {
    return {
      success: false,
      error: "You are not authorized to edit this feedback.",
    };
  }

  const { error: updateError } = await supabase
    .from("appointment_feedback")
    .update({
      rating,
      feedback_text: feedbackText?.trim() || null,
    })
    .eq("id", existing.id)
    .eq("client_id", userProfileId);

  if (updateError) {
    console.error("Failed to update feedback:", updateError);
    return { success: false, error: updateError.message };
  }

  return { success: true, error: null };
}

/**
 * Deletes the client's feedback for a session.
 */
export async function deleteAppointmentFeedback(
  appointmentId: string,
): Promise<FeedbackMutationResult> {
  const { userProfileId } = await requireRole(["CLIENT"]);
  const supabase = await createClient();

  const { data: existing, error: fetchError } = await supabase
    .from("appointment_feedback")
    .select("id, client_id")
    .eq("appointment_id", appointmentId)
    .maybeSingle();

  if (fetchError || !existing) {
    return { success: false, error: "Feedback record not found." };
  }

  if (existing.client_id !== userProfileId) {
    return {
      success: false,
      error: "You are not authorized to delete this feedback.",
    };
  }

  const { error: deleteError } = await supabase
    .from("appointment_feedback")
    .delete()
    .eq("id", existing.id)
    .eq("client_id", userProfileId);

  if (deleteError) {
    console.error("Failed to delete feedback:", deleteError);
    return { success: false, error: deleteError.message };
  }

  return { success: true, error: null };
}
