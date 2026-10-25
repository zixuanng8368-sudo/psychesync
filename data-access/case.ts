import "server-only";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  CaseAppointmentSummary,
  CaseItem,
  CaseMilestoneStage,
  CaseProgressStats,
} from "@/type/case";
import { cache } from "react";

export const getPractitionerCases = cache(
  async (
    practitionerId?: string,
  ): Promise<{ data: CaseItem[] | null; error: string | null }> => {
    try {
      const { userProfileId, role } = await requireRole([
        "PRACTITIONER",
        "ADMIN",
      ]);
      const effectivePractitionerId =
        role === "ADMIN" && practitionerId ? practitionerId : userProfileId;

      const supabase = await createClient();

      let query = supabase
        .from("case")
        .select(
          `
          id,
          client_id,
          practitioner_id,
          case_title,
          case_description,
          diagnosis,
          treatment_plan,
          case_status,
          opened_date,
          closed_date,
          created_at,
          updated_at,
          client:user_profile!case_client_id_fkey (
            id,
            first_name,
            middle_name,
            last_name,
            email,
            image,
            phone_number
          ),
          practitioner:user_profile!case_practitioner_id_fkey (
            id,
            first_name,
            middle_name,
            last_name,
            email,
            image
          )
        `,
        )
        .order("opened_date", { ascending: false });

      if (role !== "ADMIN" || effectivePractitionerId) {
        query = query.eq("practitioner_id", effectivePractitionerId);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching practitioner cases:", error);
        return { data: null, error: error.message };
      }

      return { data: (data as unknown as CaseItem[]) || [], error: null };
    } catch (err: unknown) {
      console.error("Exception in getPractitionerCases:", err);
      return {
        data: null,
        error: err instanceof Error ? err.message : "Failed to load cases.",
      };
    }
  },
);

export const getClientCases = cache(
  async (
    clientId: string,
  ): Promise<{ data: CaseItem[] | null; error: string | null }> => {
    try {
      const { userProfileId, role } = await requireRole([
        "PRACTITIONER",
        "ADMIN",
      ]);
      const supabase = await createClient();

      let query = supabase
        .from("case")
        .select(
          `
          id,
          client_id,
          practitioner_id,
          case_title,
          case_description,
          diagnosis,
          treatment_plan,
          case_status,
          opened_date,
          closed_date,
          created_at,
          updated_at,
          client:user_profile!case_client_id_fkey (
            id,
            first_name,
            middle_name,
            last_name,
            email,
            image,
            phone_number
          ),
          practitioner:user_profile!case_practitioner_id_fkey (
            id,
            first_name,
            middle_name,
            last_name,
            email,
            image
          )
        `,
        )
        .eq("client_id", clientId)
        .order("opened_date", { ascending: false })
        .order("created_at", { ascending: false });

      if (role === "PRACTITIONER") {
        query = query.eq("practitioner_id", userProfileId);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching client cases:", error);
        return { data: null, error: error.message };
      }

      return { data: (data as unknown as CaseItem[]) || [], error: null };
    } catch (err: unknown) {
      console.error("Exception in getClientCases:", err);
      return {
        data: null,
        error: err instanceof Error ? err.message : "Failed to load cases.",
      };
    }
  },
);

export const getCaseById = cache(
  async (
    caseId: string,
  ): Promise<{ data: CaseItem | null; error: string | null }> => {
    try {
      const { userProfileId, role } = await requireRole([
        "PRACTITIONER",
        "ADMIN",
      ]);
      const supabase = await createClient();

      let query = supabase
        .from("case")
        .select(
          `
          id,
          client_id,
          practitioner_id,
          case_title,
          case_description,
          diagnosis,
          treatment_plan,
          case_status,
          opened_date,
          closed_date,
          created_at,
          updated_at,
          client:user_profile!case_client_id_fkey (
            id,
            first_name,
            middle_name,
            last_name,
            email,
            image,
            phone_number
          ),
          practitioner:user_profile!case_practitioner_id_fkey (
            id,
            first_name,
            middle_name,
            last_name,
            email,
            image
          )
        `,
        )
        .eq("id", caseId);

      if (role === "PRACTITIONER") {
        query = query.eq("practitioner_id", userProfileId);
      }

      const { data, error } = await query.maybeSingle();

      if (error) {
        console.error("Error fetching case by ID:", error);
        return { data: null, error: error.message };
      }

      if (!data) {
        return { data: null, error: "Case not found or access denied." };
      }

      return { data: data as unknown as CaseItem, error: null };
    } catch (err: unknown) {
      console.error("Exception in getCaseById:", err);
      return {
        data: null,
        error: err instanceof Error ? err.message : "Failed to retrieve case.",
      };
    }
  },
);

export const getCaseAppointments = cache(
  async (
    caseId: string,
  ): Promise<{ data: CaseAppointmentSummary[] | null; error: string | null }> => {
    try {
      await requireRole(["PRACTITIONER", "ADMIN"]);
      const supabase = await createClient();

      const { data, error } = await supabase
        .from("appointment")
        .select(
          `
          id,
          appointment_date,
          start_time,
          end_time,
          appointment_status,
          service:service!appointment_service_id_fkey (
            service_name
          ),
          service_mode:service_mode!appointment_service_mode_id_fkey (
            service_method
          ),
          clinical_notes:clinical_notes!clinical_notes_appointment_id_fkey (
            id,
            note_title,
            is_locked,
            locked_at,
            updated_at
          )
        `,
        )
        .eq("case_id", caseId)
        .order("appointment_date", { ascending: false })
        .order("start_time", { ascending: false });

      if (error) {
        console.error("Error fetching case appointments:", error);
        return { data: null, error: error.message };
      }

      type RawRow = {
        id: string;
        appointment_date: string;
        start_time: string;
        end_time: string;
        appointment_status: string;
        service?: { service_name: string } | null;
        service_mode?: { service_method: string } | null;
        clinical_notes?: {
          id: string;
          note_title: string | null;
          is_locked: boolean;
          locked_at: string | null;
          updated_at: string;
        }[] | {
          id: string;
          note_title: string | null;
          is_locked: boolean;
          locked_at: string | null;
          updated_at: string;
        } | null;
      };

      const formatted: CaseAppointmentSummary[] = ((data as unknown as RawRow[]) || []).map(
        (row) => {
          const rawNote = Array.isArray(row.clinical_notes)
            ? row.clinical_notes[0]
            : row.clinical_notes;

          return {
            id: row.id,
            appointment_date: row.appointment_date,
            start_time: row.start_time,
            end_time: row.end_time,
            appointment_status: row.appointment_status,
            service_name: row.service?.service_name,
            service_method: row.service_mode?.service_method,
            clinical_note: rawNote || null,
          };
        },
      );

      return { data: formatted, error: null };
    } catch (err: unknown) {
      console.error("Exception in getCaseAppointments:", err);
      return {
        data: null,
        error:
          err instanceof Error
            ? err.message
            : "Failed to load case appointments.",
      };
    }
  },
);

export const getCaseProgressStats = cache(
  async (
    caseId: string,
  ): Promise<{ data: CaseProgressStats | null; error: string | null }> => {
    try {
      const [caseRes, apptsRes] = await Promise.all([
        getCaseById(caseId),
        getCaseAppointments(caseId),
      ]);

      if (caseRes.error || !caseRes.data) {
        return { data: null, error: caseRes.error || "Case not found." };
      }

      const caseItem = caseRes.data;
      const appts = apptsRes.data || [];

      const totalSessions = appts.length;
      let completedSessions = 0;
      let cancelledSessions = 0;
      let noShowSessions = 0;
      let upcomingSessions = 0;

      const today = new Date().toISOString().split("T")[0];

      for (const a of appts) {
        if (a.appointment_status === "COMPLETED") {
          completedSessions++;
        } else if (
          a.appointment_status === "CANCEL" ||
          a.appointment_status === "REJECTED"
        ) {
          cancelledSessions++;
        } else if (
          a.appointment_status === "NO_SHOW" ||
          a.appointment_status === "NO SHOW"
        ) {
          noShowSessions++;
        } else if (
          a.appointment_status === "CONFIRMED" &&
          a.appointment_date >= today
        ) {
          upcomingSessions++;
        }
      }

      const attendanceBase = completedSessions + noShowSessions;
      const attendanceRate =
        attendanceBase > 0
          ? Math.round((completedSessions / attendanceBase) * 100)
          : totalSessions > 0
            ? Math.round((completedSessions / totalSessions) * 100)
            : 0;

      // Active duration calculation
      const startDate = new Date(caseItem.opened_date || caseItem.created_at);
      const endDate = caseItem.closed_date
        ? new Date(caseItem.closed_date)
        : new Date();
      const diffMs = Math.max(0, endDate.getTime() - startDate.getTime());
      const weeksActive = Math.max(
        1,
        Math.round(diffMs / (1000 * 60 * 60 * 24 * 7)),
      );

      // Milestone stage calculation
      let milestoneStage: CaseMilestoneStage = "INTAKE";
      if (caseItem.case_status === "CLOSED") {
        milestoneStage = "DISCHARGE";
      } else if (completedSessions === 0) {
        milestoneStage = "INTAKE";
      } else if (completedSessions <= 4) {
        milestoneStage = "ACTIVE_INTERVENTION";
      } else {
        milestoneStage = "MAINTENANCE";
      }

      return {
        data: {
          totalSessions,
          completedSessions,
          cancelledSessions,
          noShowSessions,
          upcomingSessions,
          attendanceRate,
          weeksActive,
          milestoneStage,
        },
        error: null,
      };
    } catch (err: unknown) {
      console.error("Exception in getCaseProgressStats:", err);
      return {
        data: null,
        error:
          err instanceof Error
            ? err.message
            : "Failed to compute case progress.",
      };
    }
  },
);
