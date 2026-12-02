import "server-only";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { createInAppNotificationServer } from "@/data-access/notification";
import { NotificationType } from "@/type/notification";
import { getTodayDateString } from "@/util/formatter";

export type MutationResult = {
  success: boolean;
  error: string | null;
};

/**
 * Updates the clinical status of an appointment (e.g. COMPLETED, NO_SHOW, CANCEL).
 */
export async function updateAppointmentStatus(
  appointmentId: string,
  status: "CONFIRMED" | "COMPLETED" | "NO_SHOW" | "CANCEL",
): Promise<MutationResult> {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);
  const supabase = await createClient();

  const { error: updateError } = await supabase
    .from("appointment")
    .update({ appointment_status: status })
    .eq("id", appointmentId)
    .eq("practitioner_id", userProfileId);

  if (updateError) {
    console.error("Failed to update appointment status:", updateError);
    return { success: false, error: updateError.message };
  }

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

      await createInAppNotificationServer({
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
 * Updates the meeting URL for an appointment.
 */
export async function updateAppointmentMeetingUrl(
  appointmentId: string,
  meetingUrl: string,
): Promise<MutationResult> {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);
  const supabase = await createClient();

  const { error: updateError } = await supabase
    .from("appointment")
    .update({ google_meet_url: meetingUrl.trim() || null })
    .eq("id", appointmentId)
    .eq("practitioner_id", userProfileId);

  if (updateError) {
    console.error("Failed to update appointment meeting link:", updateError);
    return { success: false, error: updateError.message };
  }

  return { success: true, error: null };
}

/**
 * Allows a client to cancel an upcoming CONFIRMED appointment.
 */
export async function cancelClientAppointment(
  appointmentId: string,
): Promise<MutationResult> {
  const { userProfileId } = await requireRole(["CLIENT"]);
  const supabase = await createClient();

  const { data: appointment, error: fetchError } = await supabase
    .from("appointment")
    .select("id, client_id, practitioner_id, appointment_date, start_time, appointment_status")
    .eq("id", appointmentId)
    .single();

  if (fetchError || !appointment) {
    return { success: false, error: "Appointment not found." };
  }

  if (appointment.client_id !== userProfileId) {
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
    .eq("client_id", userProfileId);

  if (updateError) {
    console.error("Failed to cancel appointment:", updateError);
    return { success: false, error: updateError.message };
  }

  try {
    if (appointment.practitioner_id) {
      await createInAppNotificationServer({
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
 * Practitioner or Admin books an appointment for a client under an active case.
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
  const { userProfileId } = await requireRole(["PRACTITIONER", "ADMIN"]);
  const supabase = await createClient();

  const todayStr = getTodayDateString();
  if (appointmentDate < todayStr) {
    return {
      success: false,
      error: "Appointments cannot be scheduled for past dates.",
    };
  }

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
  const formattedEndTime = calculateTimeWithOffset(startTime, duration);
  const formattedOccupiedStart = calculateTimeWithOffset(startTime, -bufferBefore);
  const formattedOccupiedEnd = calculateTimeWithOffset(
    startTime,
    duration + bufferAfter,
  );

  let targetPractitionerId = userProfileId;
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

  try {
    await createInAppNotificationServer({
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
