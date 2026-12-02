import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

export interface ClientFeedbackSessionItem {
  appointmentId: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  serviceName: string;
  serviceMethod: string;
  practitionerName: string;
  practitionerImage: string | null;
  feedback: {
    id: string;
    rating: number;
    feedback_text: string | null;
    created_at: string;
  } | null;
}

/**
 * Fetches all completed consultations for the logged-in client along with any submitted feedback.
 */
export const getClientFeedbackHistory = cache(
  async (): Promise<{
    sessions: ClientFeedbackSessionItem[];
    error: string | null;
  }> => {
    try {
      const { userProfileId } = await requireRole(["CLIENT"]);
      const supabase = await createClient();

      const { data, error } = await supabase
        .from("appointment")
        .select(
          `
          id,
          appointment_date,
          start_time,
          end_time,
          practitioner:user_profile!appointment_practitioner_id_fkey (
            first_name,
            middle_name,
            last_name,
            image
          ),
          service:service!appointment_service_id_fkey (
            service_name
          ),
          service_mode:service_mode!appointment_service_mode_id_fkey (
            service_method
          ),
          feedback:appointment_feedback (
            id,
            rating,
            feedback_text,
            created_at
          )
        `,
        )
        .eq("client_id", userProfileId)
        .eq("appointment_status", "COMPLETED")
        .order("appointment_date", { ascending: false })
        .order("start_time", { ascending: false });

      if (error) {
        console.error("Failed to fetch client feedback history:", error);
        return { sessions: [], error: error.message };
      }

      const sessions: ClientFeedbackSessionItem[] = (data || []).map((row) => {
        const pract = Array.isArray(row.practitioner)
          ? row.practitioner[0]
          : row.practitioner;
        const svc = Array.isArray(row.service) ? row.service[0] : row.service;
        const mode = Array.isArray(row.service_mode)
          ? row.service_mode[0]
          : row.service_mode;
        const fb = Array.isArray(row.feedback)
          ? row.feedback[0] ?? null
          : row.feedback ?? null;

        const practitionerName = pract
          ? [pract.first_name, pract.middle_name, pract.last_name]
              .filter(Boolean)
              .join(" ")
          : "Practitioner";

        return {
          appointmentId: row.id,
          appointmentDate: row.appointment_date,
          startTime: row.start_time,
          endTime: row.end_time,
          serviceName: svc?.service_name ?? "Clinical Consultation",
          serviceMethod: mode?.service_method ?? "ONLINE",
          practitionerName,
          practitionerImage: pract?.image ?? null,
          feedback: fb,
        };
      });

      return { sessions, error: null };
    } catch (err) {
      console.error("Error in getClientFeedbackHistory:", err);
      return {
        sessions: [],
        error: err instanceof Error ? err.message : "Failed to load feedback history.",
      };
    }
  },
);
