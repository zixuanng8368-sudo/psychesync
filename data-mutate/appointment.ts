"use client";

import { createClient } from "@/lib/supabase/client";
import { createInAppNotification } from "./notification";
import { NotificationType } from "@/type/notification";
import { formatFullName, getTodayDateString } from "@/util/formatter";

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
    .select("id, role, first_name, middle_name, last_name")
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

  // Notify client of status update
  try {
    const { data: aptData } = await supabase
      .from("appointment")
      .select("client_id, appointment_date, start_time")
      .eq("id", appointmentId)
      .single();

    if (aptData?.client_id) {
      const statusLabel =
        status === "CONFIRMED"
          ? "Confirmed"
          : status === "CANCEL"
            ? "Cancelled"
            : status === "COMPLETED"
              ? "Completed"
              : status === "NO_SHOW"
                ? "Marked as No Show"
                : "Updated";

      await createInAppNotification({
        userId: aptData.client_id,
        title: `Appointment ${statusLabel}`,
        message: `Your appointment on ${aptData.appointment_date || "the scheduled date"} has been ${statusLabel.toLowerCase()}.`,
        notificationType: NotificationType.APPOINTMENT,
        link: `/portal/appointments`,
      });
    }
  } catch (err) {
    console.error("Failed to dispatch appointment notification to client:", err);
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

/**
 * Allows a client to cancel an upcoming CONFIRMED appointment.
 * Future sessions only constraint enforced.
 */
export async function cancelClientAppointment(
  appointmentId: string,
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
    .select("id, role, first_name, middle_name, last_name")
    .eq("user_id", user.id)
    .single();

  if (profileError || !profile || profile.role !== "CLIENT") {
    return {
      success: false,
      error: "Only clients can perform this cancellation.",
    };
  }

  // Fetch appointment to verify ownership and future date
  const { data: appointment, error: fetchError } = await supabase
    .from("appointment")
    .select("id, client_id, practitioner_id, appointment_date, start_time, appointment_status")
    .eq("id", appointmentId)
    .single();

  if (fetchError || !appointment) {
    return { success: false, error: "Appointment not found." };
  }

  if (appointment.client_id !== profile.id) {
    return {
      success: false,
      error: "You are not authorized to cancel this appointment.",
    };
  }

  if (appointment.appointment_status !== "CONFIRMED") {
    return {
      success: false,
      error: "Only confirmed appointments can be cancelled.",
    };
  }

  // Check if session date/time has already passed
  const sessionDateTime = new Date(
    `${appointment.appointment_date}T${appointment.start_time.slice(0, 5)}:00`,
  );
  if (sessionDateTime < new Date()) {
    return {
      success: false,
      error: "Past or in-progress appointments cannot be cancelled.",
    };
  }

  const { error: updateError } = await supabase
    .from("appointment")
    .update({ appointment_status: "CANCEL" })
    .eq("id", appointmentId)
    .eq("client_id", profile.id);

  if (updateError) {
    console.error("Failed to cancel appointment:", updateError);
    return { success: false, error: updateError.message };
  }

  // Notify practitioner of client cancellation
  try {
    if (appointment.practitioner_id) {
      await createInAppNotification({
        userId: appointment.practitioner_id,
        title: "Appointment Cancelled by Client",
        message: `The appointment scheduled for ${appointment.appointment_date} has been cancelled by the client.`,
        notificationType: NotificationType.APPOINTMENT,
        link: `/dashboard/appointment`,
      });
    }
  } catch (err) {
    console.error("Failed to dispatch cancellation notification to practitioner:", err);
  }

  return { success: true, error: null };
}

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
}): Promise<MutationResult> {
  const supabase = createClient();

  if (rating < 1 || rating > 5) {
    return { success: false, error: "Rating must be between 1 and 5 stars." };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Authentication required." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("user_profile")
    .select("id, role, first_name, middle_name, last_name")
    .eq("user_id", user.id)
    .single();

  if (profileError || !profile || profile.role !== "CLIENT") {
    return {
      success: false,
      error: "Only clients can submit session feedback.",
    };
  }

  // Verify appointment is COMPLETED and belongs to client
  const { data: appt, error: apptError } = await supabase
    .from("appointment")
    .select("id, client_id, practitioner_id, appointment_status")
    .eq("id", appointmentId)
    .single();

  if (apptError || !appt) {
    return { success: false, error: "Appointment not found." };
  }

  if (appt.client_id !== profile.id) {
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

  // Check if feedback already submitted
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
      client_id: profile.id,
      practitioner_id: appt.practitioner_id,
      rating,
      feedback_text: feedbackText?.trim() || null,
    });

  if (insertError) {
    console.error("Failed to submit feedback:", insertError);
    return { success: false, error: insertError.message };
  }

  // Notify practitioner of client feedback
  try {
    if (appt.practitioner_id) {
      const clientName =
        formatFullName(
          profile.first_name,
          profile.middle_name,
          profile.last_name,
        ) || "Client";

      const stars = "★".repeat(rating);
      const feedbackSnippet = feedbackText?.trim()
        ? ` "${feedbackText.trim().slice(0, 80)}${feedbackText.trim().length > 80 ? "..." : ""}"`
        : "";

      await createInAppNotification({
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

function calculateTimeWithOffset(
  timeString: string,
  offsetMinutes: number,
): string {
  const [hours, minutes] = timeString.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, minutes + Number(offsetMinutes));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:00+00`;
}

/**
 * Practitioner books an appointment for a client under an active case.
 */
export async function createCaseAppointment({
  caseId,
  clientId,
  serviceId,
  serviceModeId,
  appointmentDate,
  startTime,
}: {
  caseId: string;
  clientId: string;
  serviceId: string;
  serviceModeId: string;
  appointmentDate: string;
  startTime: string;
}): Promise<MutationResult> {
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

  if (
    profileError ||
    !profile ||
    (profile.role !== "PRACTITIONER" && profile.role !== "ADMIN")
  ) {
    return {
      success: false,
      error: "Only practitioners or admins can schedule case appointments.",
    };
  }

  const todayStr = getTodayDateString();
  if (appointmentDate < todayStr) {
    return {
      success: false,
      error: "Appointments cannot be scheduled for past dates.",
    };
  }

  // 1. Fetch service details for duration & buffer minutes
  const { data: service, error: serviceError } = await supabase
    .from("service")
    .select("id, duration, buffer_before_minute, buffer_after_minute")
    .eq("id", serviceId)
    .single();

  if (serviceError || !service) {
    return { success: false, error: "Invalid counselling service selected." };
  }

  const duration = Number(service.duration);
  const bufferBefore = Number(service.buffer_before_minute || 0);
  const bufferAfter = Number(service.buffer_after_minute || 0);

  const formattedStartTime = `${startTime}:00+00`;
  const formattedEndTime = calculateTimeWithOffset(
    startTime,
    duration,
  );
  const formattedOccupiedStart = calculateTimeWithOffset(
    startTime,
    -bufferBefore,
  );
  const formattedOccupiedEnd = calculateTimeWithOffset(
    startTime,
    duration + bufferAfter,
  );

  // Resolve practitioner: use the case's assigned practitioner if exists, else current practitioner profile
  let targetPractitionerId = profile.id;
  if (caseId) {
    const { data: caseRow } = await supabase
      .from("case")
      .select("practitioner_id")
      .eq("id", caseId)
      .maybeSingle();

    if (caseRow?.practitioner_id) {
      targetPractitionerId = caseRow.practitioner_id;
    }
  }

  // 2. Strict interval collision check: candOccupiedStart < bookedOccupiedEnd && candOccupiedEnd > bookedOccupiedStart
  const { data: conflicts, error: conflictError } = await supabase
    .from("appointment")
    .select("id")
    .eq("practitioner_id", targetPractitionerId)
    .eq("appointment_date", appointmentDate)
    .not("appointment_status", "in", '("CANCEL","REJECTED")')
    .lt("occupied_start", formattedOccupiedEnd)
    .gt("occupied_end", formattedOccupiedStart);

  if (conflictError) {
    return { success: false, error: conflictError.message };
  }

  if (conflicts && conflicts.length > 0) {
    return {
      success: false,
      error:
        "This time slot conflicts with an existing booking or buffer window. Please select another slot.",
    };
  }

  // 3. Insert appointment with case_id
  const { error: insertError } = await supabase.from("appointment").insert({
    case_id: caseId,
    client_id: clientId,
    practitioner_id: targetPractitionerId,
    service_id: serviceId,
    service_mode_id: serviceModeId,
    appointment_date: appointmentDate,
    start_time: formattedStartTime,
    end_time: formattedEndTime,
    occupied_start: formattedOccupiedStart,
    occupied_end: formattedOccupiedEnd,
    appointment_status: "CONFIRMED",
    billing_status: "UNBILLED",
  });

  if (insertError) {
    console.error("Failed to create case appointment:", insertError);
    return { success: false, error: insertError.message };
  }

  // Notify client of new appointment
  try {
    await createInAppNotification({
      userId: clientId,
      title: "New Appointment Scheduled",
      message: `A new session has been scheduled for ${appointmentDate} at ${formattedStartTime.slice(0, 5)}.`,
      notificationType: NotificationType.APPOINTMENT,
      link: `/portal/appointments`,
    });
  } catch (err) {
    console.error("Failed to dispatch appointment notification to client:", err);
  }

  return { success: true, error: null };
}
