import "server-only";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppointmentItem } from "@/type/appointment";

export async function getPractitionerAppointments(): Promise<{
  data: AppointmentItem[] | null;
  error: Error | null;
}> {
  try {
    const { userProfileId } = await requireRole(["PRACTITIONER"]);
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
        )
      `,
      )
      .eq("practitioner_id", userProfileId)
      .order("appointment_date", { ascending: false })
      .order("start_time", { ascending: true });

    if (error) {
      console.error("Failed to fetch practitioner appointments:", error);
      return { data: null, error: new Error(error.message) };
    }

    return { data: (data as unknown as AppointmentItem[]) ?? [], error: null };
  } catch (err: unknown) {
    console.error("Error in getPractitionerAppointments:", err);
    return {
      data: null,
      error:
        err instanceof Error
          ? err
          : new Error("Failed to load appointments"),
    };
  }
}

export async function getPractitionerAppointmentById(
  appointmentId: string,
): Promise<{
  data: AppointmentItem | null;
  error: Error | null;
}> {
  try {
    const { userProfileId, role } = await requireRole(["PRACTITIONER", "ADMIN"]);
    const supabase = await createClient();

    let query = supabase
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
      .eq("id", appointmentId);

    if (role === "PRACTITIONER") {
      query = query.eq("practitioner_id", userProfileId);
    }

    const { data, error } = await query.single();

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

    const formatted: AppointmentItem = {
      ...(data as unknown as AppointmentItem),
      feedback: normalizedFeedback,
    };

    return { data: formatted, error: null };
  } catch (err: unknown) {
    return {
      data: null,
      error:
        err instanceof Error
          ? err
          : new Error("Failed to retrieve appointment"),
    };
  }
}

export async function getClientAppointments(): Promise<{
  data: AppointmentItem[] | null;
  error: Error | null;
}> {
  try {
    const { userProfileId } = await requireRole(["CLIENT"]);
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
      .eq("client_id", userProfileId)
      .order("appointment_date", { ascending: false })
      .order("start_time", { ascending: true });

    if (error) {
      console.error("Failed to fetch client appointments:", error);
      return { data: null, error: new Error(error.message) };
    }

    const formattedList: AppointmentItem[] = ((data as unknown as Record<string, unknown>[]) ?? []).map(
      (item) => {
        const normalizedFeedback = Array.isArray(item.feedback)
          ? item.feedback[0] ?? null
          : item.feedback ?? null;

        return {
          ...(item as unknown as AppointmentItem),
          feedback: normalizedFeedback,
        };
      },
    );

    return { data: formattedList, error: null };
  } catch (err: unknown) {
    console.error("Error in getClientAppointments:", err);
    return {
      data: null,
      error:
        err instanceof Error
          ? err
          : new Error("Failed to load appointments"),
    };
  }
}
