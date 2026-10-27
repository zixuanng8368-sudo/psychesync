import "server-only";
import { getOptionalUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppointmentItem } from "@/type/appointment";

export type TelehealthSessionData = {
  appointment: AppointmentItem;
  currentUserId: string;
  currentUserProfileId: string;
  currentUserRole: "CLIENT" | "PRACTITIONER" | "ADMIN";
  currentUserName: string;
  partnerProfileId: string;
  partnerName: string;
  partnerImage: string | null;
  roomId: string;
  isPractitioner: boolean;
};

export async function getTelehealthSession(
  appointmentId: string,
): Promise<{ data: TelehealthSessionData | null; error: Error | null }> {
  try {
    const authUser = await getOptionalUser();
    if (!authUser || !authUser.user || !authUser.userProfileId) {
      return { data: null, error: new Error("Unauthorized: User not authenticated.") };
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("appointment")
      .select(
        `
        id,
        case_id,
        appointment_date,
        start_time,
        end_time,
        occupied_start,
        occupied_end,
        google_meet_url,
        appointment_status,
        billing_status,
        client:user_profile!appointment_client_id_fkey (
          id,
          first_name,
          middle_name,
          last_name,
          image,
          email,
          phone_number
        ),
        practitioner:user_profile!appointment_practitioner_id_fkey (
          id,
          first_name,
          middle_name,
          last_name,
          image,
          email
        ),
        service:service!appointment_service_id_fkey (
          id,
          service_name,
          duration,
          price
        ),
        service_mode:service_mode!appointment_service_mode_id_fkey (
          id,
          service_method
        ),
        feedback:appointment_feedback (
          id,
          appointment_id,
          client_id,
          practitioner_id,
          rating,
          feedback_text,
          created_at
        )
      `,
      )
      .eq("id", appointmentId)
      .single();

    if (error || !data) {
      return {
        data: null,
        error: new Error(error?.message ?? "Appointment not found"),
      };
    }

    const rawData = data as unknown as Record<string, unknown>;
    const normalizedFeedback = Array.isArray(rawData.feedback)
      ? rawData.feedback[0] ?? null
      : rawData.feedback ?? null;

    const appointment: AppointmentItem = {
      ...(data as unknown as AppointmentItem),
      feedback: normalizedFeedback,
    };

    const isClient = appointment.client?.id === authUser.userProfileId;
    const isPractitioner = appointment.practitioner?.id === authUser.userProfileId;
    const isAdmin = authUser.role === "ADMIN";

    if (!isClient && !isPractitioner && !isAdmin) {
      return {
        data: null,
        error: new Error("Forbidden: You are not a designated participant in this consultation."),
      };
    }

    const currentUserName = isPractitioner || isAdmin
      ? `${appointment.practitioner?.first_name ?? "Practitioner"} ${appointment.practitioner?.last_name ?? ""}`.trim()
      : `${appointment.client?.first_name ?? "Client"} ${appointment.client?.last_name ?? ""}`.trim();

    const partnerProfileId = isPractitioner || isAdmin
      ? appointment.client?.id ?? ""
      : appointment.practitioner?.id ?? "";

    const partnerName = isPractitioner || isAdmin
      ? `${appointment.client?.first_name ?? "Client"} ${appointment.client?.last_name ?? ""}`.trim()
      : `Dr. ${appointment.practitioner?.first_name ?? "Practitioner"} ${appointment.practitioner?.last_name ?? ""}`.trim();

    const partnerImage = isPractitioner || isAdmin
      ? appointment.client?.image ?? null
      : appointment.practitioner?.image ?? null;

    const roomId = `psyche-${appointment.id}`;

    return {
      data: {
        appointment,
        currentUserId: authUser.user.id,
        currentUserProfileId: authUser.userProfileId,
        currentUserRole: authUser.role as "CLIENT" | "PRACTITIONER" | "ADMIN",
        currentUserName,
        partnerProfileId,
        partnerName,
        partnerImage,
        roomId,
        isPractitioner: isPractitioner || isAdmin,
      },
      error: null,
    };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error("Failed to load telehealth session"),
    };
  }
}
