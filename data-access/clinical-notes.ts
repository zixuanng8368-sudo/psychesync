import "server-only";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ClinicalNoteItem } from "@/type/clinical-notes";
import { cache } from "react";

export const getAppointmentClinicalNote = cache(
  async (
    appointmentId: string,
  ): Promise<{ data: ClinicalNoteItem | null; error: string | null }> => {
    try {
      const { userProfileId, role } = await requireRole([
        "PRACTITIONER",
        "ADMIN",
      ]);
      const supabase = await createClient();

      let query = supabase
        .from("clinical_notes")
        .select(
          `
          id,
          appointment_id,
          practitioner_id,
          note_title,
          subjective,
          objective,
          assessment,
          plan,
          additional,
          is_locked,
          locked_at,
          created_at,
          updated_at,
          appointment:appointment!clinical_notes_appointment_id_fkey (
            id,
            appointment_date,
            start_time,
            end_time,
            case_id,
            service:service!appointment_service_id_fkey (
              service_name
            ),
            service_mode:service_mode!appointment_service_mode_id_fkey (
              service_method
            )
          )
        `,
        )
        .eq("appointment_id", appointmentId);

      if (role === "PRACTITIONER") {
        query = query.eq("practitioner_id", userProfileId);
      }

      const { data, error } = await query.maybeSingle();

      if (error) {
        console.error("Error fetching clinical note:", error);
        return { data: null, error: error.message };
      }

      return { data: (data as unknown as ClinicalNoteItem) || null, error: null };
    } catch (err: unknown) {
      console.error("Exception in getAppointmentClinicalNote:", err);
      return {
        data: null,
        error:
          err instanceof Error
            ? err.message
            : "Failed to load clinical note.",
      };
    }
  },
);

export const getCaseClinicalNotes = cache(
  async (
    caseId: string,
  ): Promise<{ data: ClinicalNoteItem[] | null; error: string | null }> => {
    try {
      const { userProfileId, role } = await requireRole([
        "PRACTITIONER",
        "ADMIN",
      ]);
      const supabase = await createClient();

      // First find all appointment IDs belonging to this case
      const { data: appointments, error: apptError } = await supabase
        .from("appointment")
        .select("id")
        .eq("case_id", caseId);

      if (apptError) {
        console.error("Error fetching case appointments for notes:", apptError);
        return { data: null, error: apptError.message };
      }

      const apptIds = (appointments || []).map((a) => a.id);
      if (apptIds.length === 0) {
        return { data: [], error: null };
      }

      let query = supabase
        .from("clinical_notes")
        .select(
          `
          id,
          appointment_id,
          practitioner_id,
          note_title,
          subjective,
          objective,
          assessment,
          plan,
          additional,
          is_locked,
          locked_at,
          created_at,
          updated_at,
          appointment:appointment!clinical_notes_appointment_id_fkey (
            id,
            appointment_date,
            start_time,
            end_time,
            case_id,
            service:service!appointment_service_id_fkey (
              service_name
            ),
            service_mode:service_mode!appointment_service_mode_id_fkey (
              service_method
            )
          )
        `,
        )
        .in("appointment_id", apptIds)
        .order("created_at", { ascending: false });

      if (role === "PRACTITIONER") {
        query = query.eq("practitioner_id", userProfileId);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching case clinical notes:", error);
        return { data: null, error: error.message };
      }

      return { data: (data as unknown as ClinicalNoteItem[]) || [], error: null };
    } catch (err: unknown) {
      console.error("Exception in getCaseClinicalNotes:", err);
      return {
        data: null,
        error:
          err instanceof Error
            ? err.message
            : "Failed to load case clinical notes.",
      };
    }
  },
);
