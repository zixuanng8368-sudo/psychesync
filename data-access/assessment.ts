import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import {
  AssessmentAssignment,
  AssessmentResponse,
  AssessmentTemplate,
  AssessmentTrendDataPoint,
} from "@/type/assessment";

/**
 * Retrieves assessment templates.
 * Returns system templates (PHQ-9, DASS-21, etc.) plus custom templates created by the current user.
 */
export const getAssessmentTemplates = cache(
  async (options?: {
    category?: string;
    search?: string;
  }): Promise<{ data: AssessmentTemplate[]; error: string | null }> => {
    try {
      const { userProfileId, role } = await requireRole([
        "PRACTITIONER",
        "ADMIN",
        "CLIENT",
      ]);
      const supabase = await createClient();

      let query = supabase
        .from("assessment_template")
        .select(
          `
          id,
          practitioner_id,
          title,
          description,
          instructions,
          category,
          is_system,
          estimated_minutes,
          calculation_type,
          formula,
          categories,
          global_ranges,
          status,
          created_at,
          updated_at,
          creator:user_profile!assessment_template_practitioner_id_fkey (
            id,
            role,
            first_name,
            last_name
          )
        `
        )
        .eq("status", "ACTIVE")
        .order("is_system", { ascending: false })
        .order("title", { ascending: true });

      if (options?.category && options.category !== "ALL") {
        query = query.eq("category", options.category);
      }

      if (options?.search) {
        query = query.ilike("title", `%${options.search}%`);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching assessment templates:", error);
        return { data: [], error: error.message };
      }

      // Also get question count for each template
      const templateIds = (data || []).map((t) => t.id);
      let questionCounts: Record<string, number> = {};

      if (templateIds.length > 0) {
        const { data: countData } = await supabase
          .from("assessment_question")
          .select("template_id");

        if (countData) {
          questionCounts = countData.reduce(
            (acc: Record<string, number>, item: { template_id: string }) => {
              acc[item.template_id] = (acc[item.template_id] || 0) + 1;
              return acc;
            },
            {}
          );
        }
      }

      const enriched: AssessmentTemplate[] = (data || [])
        .map((t) => ({
          ...t,
          creator: Array.isArray(t.creator) ? t.creator[0] || null : t.creator || null,
          question_count: questionCounts[t.id] || 0,
        }))
        .filter((t: AssessmentTemplate) => {
          // If admin, they see all templates
          if (role === "ADMIN") return true;
          // If practitioner, they see:
          // 1. System templates (PHQ-9, DASS-21, GAD-7)
          // 2. Templates they created themselves
          // 3. Templates created by an Administrator (clinic-wide)
          if (role === "PRACTITIONER") {
            return (
              t.is_system ||
              t.practitioner_id === userProfileId ||
              t.creator?.role === "ADMIN"
            );
          }
          return true;
        });

      return { data: enriched, error: null };
    } catch (err: unknown) {
      console.error("Exception in getAssessmentTemplates:", err);
      return {
        data: [],
        error: err instanceof Error ? err.message : "Failed to fetch templates",
      };
    }
  }
);

/**
 * Retrieves a single assessment template with its questions ordered by question_order.
 */
export const getAssessmentTemplateById = cache(
  async (
    templateId: string
  ): Promise<{ data: AssessmentTemplate | null; error: string | null }> => {
    try {
      const supabase = await createClient();

      const { data: template, error: templateError } = await supabase
        .from("assessment_template")
        .select("*")
        .eq("id", templateId)
        .single();

      if (templateError || !template) {
        return { data: null, error: templateError?.message || "Template not found" };
      }

      const { data: questions, error: questionsError } = await supabase
        .from("assessment_question")
        .select("*")
        .eq("template_id", templateId)
        .order("question_order", { ascending: true });

      if (questionsError) {
        return { data: null, error: questionsError.message };
      }

      return {
        data: {
          ...template,
          questions: questions || [],
        },
        error: null,
      };
    } catch (err: unknown) {
      console.error("Exception in getAssessmentTemplateById:", err);
      return {
        data: null,
        error: err instanceof Error ? err.message : "Failed to fetch template",
      };
    }
  }
);

/**
 * Retrieves assessment assignments for practitioner or client.
 */
export const getAssessmentAssignments = cache(
  async (filters?: {
    clientId?: string;
    practitionerId?: string;
    caseId?: string;
    status?: string;
  }): Promise<{ data: AssessmentAssignment[]; error: string | null }> => {
    try {
      const { userProfileId, role } = await requireRole([
        "PRACTITIONER",
        "ADMIN",
        "CLIENT",
      ]);
      const supabase = await createClient();

      let query = supabase
        .from("assessment_assignment")
        .select(
          `
          id,
          template_id,
          practitioner_id,
          client_id,
          case_id,
          appointment_id,
          status,
          due_date,
          practitioner_notes,
          assigned_at,
          started_at,
          completed_at,
          created_at,
          updated_at,
          template:assessment_template (
            id,
            title,
            description,
            instructions,
            category,
            estimated_minutes,
            calculation_type,
            formula,
            categories,
            global_ranges
          ),
          client:user_profile!assessment_assignment_client_id_fkey (
            id,
            first_name,
            middle_name,
            last_name,
            email,
            image,
            phone_number
          ),
          practitioner:user_profile!assessment_assignment_practitioner_id_fkey (
            id,
            first_name,
            middle_name,
            last_name,
            email,
            image
          ),
          response:assessment_response (
            id,
            total_score,
            category_scores,
            severity_level,
            interpretation_summary,
            has_critical_flag,
            share_with_client,
            submitted_at,
            reviewed_at
          )
        `
        )
        .order("assigned_at", { ascending: false });

      if (role === "CLIENT") {
        query = query.eq("client_id", userProfileId);
      } else if (filters?.clientId) {
        query = query.eq("client_id", filters.clientId);
      }

      if (filters?.practitionerId) {
        query = query.eq("practitioner_id", filters.practitionerId);
      }

      if (filters?.caseId) {
        query = query.eq("case_id", filters.caseId);
      }

      if (filters?.status && filters.status !== "ALL") {
        query = query.eq("status", filters.status);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching assignments:", error);
        return { data: [], error: error.message };
      }

      // Format response (Supabase returns array for 1-to-1 if not explicitly unwrapped)
      const formatted: AssessmentAssignment[] = (data || []).map((item) => ({
        ...item,
        client: Array.isArray(item.client) ? item.client[0] || null : item.client || null,
        practitioner: Array.isArray(item.practitioner) ? item.practitioner[0] || null : item.practitioner || null,
        template: Array.isArray(item.template) ? item.template[0] || null : item.template || null,
        response: Array.isArray(item.response)
          ? item.response[0] || null
          : item.response || null,
      })) as unknown as AssessmentAssignment[];

      return { data: formatted, error: null };
    } catch (err: unknown) {
      console.error("Exception in getAssessmentAssignments:", err);
      return {
        data: [],
        error: err instanceof Error ? err.message : "Failed to fetch assignments",
      };
    }
  }
);

/**
 * Retrieves a single assignment by ID with full template and questions (used for taking the assessment).
 */
export const getAssessmentAssignmentById = cache(
  async (
    assignmentId: string
  ): Promise<{ data: AssessmentAssignment | null; error: string | null }> => {
    try {
      const { userProfileId, role } = await requireRole([
        "PRACTITIONER",
        "ADMIN",
        "CLIENT",
      ]);
      const supabase = await createClient();

      const { data: assignment, error: assignmentError } = await supabase
        .from("assessment_assignment")
        .select(
          `
          id,
          template_id,
          practitioner_id,
          client_id,
          case_id,
          appointment_id,
          status,
          due_date,
          practitioner_notes,
          assigned_at,
          started_at,
          completed_at,
          created_at,
          updated_at,
          template:assessment_template (
            id,
            title,
            description,
            instructions,
            category,
            estimated_minutes,
            calculation_type,
            formula,
            categories,
            global_ranges
          ),
          client:user_profile!assessment_assignment_client_id_fkey (
            id,
            first_name,
            middle_name,
            last_name,
            email,
            image,
            phone_number
          ),
          practitioner:user_profile!assessment_assignment_practitioner_id_fkey (
            id,
            first_name,
            middle_name,
            last_name,
            email,
            image
          )
        `
        )
        .eq("id", assignmentId)
        .single();

      if (assignmentError || !assignment) {
        return {
          data: null,
          error: assignmentError?.message || "Assignment not found",
        };
      }

      // Authorization guard: Client can only view their own assignment
      if (role === "CLIENT" && assignment.client_id !== userProfileId) {
        return { data: null, error: "Unauthorized" };
      }

      // Fetch questions for this assignment's template
      const { data: questions, error: questionsError } = await supabase
        .from("assessment_question")
        .select("*")
        .eq("template_id", assignment.template_id)
        .order("question_order", { ascending: true });

      if (questionsError) {
        return { data: null, error: questionsError.message };
      }

      const rawTemplate = Array.isArray(assignment.template)
        ? assignment.template[0]
        : assignment.template;
      const client = Array.isArray(assignment.client)
        ? assignment.client[0]
        : assignment.client;
      const practitioner = Array.isArray(assignment.practitioner)
        ? assignment.practitioner[0]
        : assignment.practitioner;

      const fullTemplate = rawTemplate
        ? {
            ...rawTemplate,
            questions: questions || [],
          }
        : null;

      return {
        data: {
          ...assignment,
          client: client || null,
          practitioner: practitioner || null,
          template: fullTemplate as unknown as AssessmentTemplate | null,
        } as unknown as AssessmentAssignment,
        error: null,
      };
    } catch (err: unknown) {
      console.error("Exception in getAssessmentAssignmentById:", err);
      return {
        data: null,
        error: err instanceof Error ? err.message : "Failed to fetch assignment",
      };
    }
  }
);

/**
 * Retrieves detailed submission results for clinician review.
 */
export const getAssessmentResponseDetails = cache(
  async (
    responseId: string
  ): Promise<{ data: AssessmentResponse | null; error: string | null }> => {
    try {
      const { userProfileId, role } = await requireRole([
        "PRACTITIONER",
        "ADMIN",
        "CLIENT",
      ]);
      const supabase = await createClient();

      const { data: response, error: responseError } = await supabase
        .from("assessment_response")
        .select(
          `
          *,
          assignment:assessment_assignment (
            id,
            template_id,
            practitioner_id,
            client_id,
            case_id,
            appointment_id,
            status,
            due_date,
            assigned_at,
            completed_at,
            template:assessment_template (
              id,
              title,
              description,
              instructions,
              category,
              calculation_type,
              formula,
              categories,
              global_ranges
            ),
            client:user_profile!assessment_assignment_client_id_fkey (
              id,
              first_name,
              middle_name,
              last_name,
              email,
              image,
              phone_number
            ),
            practitioner:user_profile!assessment_assignment_practitioner_id_fkey (
              id,
              first_name,
              middle_name,
              last_name,
              email,
              image
            )
          )
        `
        )
        .eq("id", responseId)
        .single();

      if (responseError || !response) {
        return {
          data: null,
          error: responseError?.message || "Response record not found",
        };
      }

      // If client is accessing, ensure share_with_client is true or reject
      if (
        role === "CLIENT" &&
        (!response.share_with_client ||
          response.assignment?.client_id !== userProfileId)
      ) {
        return { data: null, error: "Result not yet shared by clinician" };
      }

      // Fetch itemized responses and matching questions
      const { data: items, error: itemsError } = await supabase
        .from("assessment_response_item")
        .select(
          `
          *,
          question:assessment_question (
            id,
            question_order,
            prompt,
            question_type,
            subscale_id,
            options,
            critical_alert_threshold
          )
        `
        )
        .eq("response_id", responseId);

      if (itemsError) {
        return { data: null, error: itemsError.message };
      }

      // Sort items by question_order
      const sortedItems = (items || []).sort((a, b) => {
        const orderA = (a as unknown as { question?: { question_order?: number } | null }).question?.question_order ?? 0;
        const orderB = (b as unknown as { question?: { question_order?: number } | null }).question?.question_order ?? 0;
        return orderA - orderB;
      });

      return {
        data: {
          ...response,
          items: sortedItems,
        } as unknown as AssessmentResponse,
        error: null,
      };
    } catch (err: unknown) {
      console.error("Exception in getAssessmentResponseDetails:", err);
      return {
        data: null,
        error: err instanceof Error ? err.message : "Failed to fetch response",
      };
    }
  }
);

/**
 * Retrieves longitudinal time-series assessment tracking data for a client.
 * Returns sorted data points formatted for Recharts line and bar graphs.
 */
export const getClientAssessmentTrendData = cache(
  async (
    clientId: string
  ): Promise<{ data: AssessmentTrendDataPoint[]; error: string | null }> => {
    try {
      await requireRole(["PRACTITIONER", "ADMIN"]);
      const supabase = await createClient();

      const { data, error } = await supabase
        .from("assessment_assignment")
        .select(
          `
          id,
          assigned_at,
          completed_at,
          template:assessment_template (
            title
          ),
          response:assessment_response (
            total_score,
            category_scores,
            severity_level,
            interpretation_summary,
            submitted_at
          )
        `
        )
        .eq("client_id", clientId)
        .in("status", ["SUBMITTED", "REVIEWED"])
        .order("completed_at", { ascending: true });

      if (error) {
        console.error("Error fetching trend data:", error);
        return { data: [], error: error.message };
      }

      const trendPoints: AssessmentTrendDataPoint[] = [];

      for (const item of data || []) {
        const resp = Array.isArray(item.response)
          ? item.response[0]
          : item.response;
        if (!resp) continue;

        const dateStr =
          resp.submitted_at || item.completed_at || item.assigned_at;
        const dateObj = new Date(dateStr);

        trendPoints.push({
          assignmentId: item.id,
          date: dateObj.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          timestamp: dateObj.getTime(),
          assessmentTitle:
            (item.template as unknown as { title?: string } | null)?.title || "Assessment",
          totalScore: Number(resp.total_score) || 0,
          severityLevel: resp.severity_level || "normal",
          severityLabel: resp.interpretation_summary || "Normal",
          categoryScores: (resp.category_scores as Record<string, number>) || {},
        });
      }

      // Sort chronologically
      trendPoints.sort((a, b) => a.timestamp - b.timestamp);

      return { data: trendPoints, error: null };
    } catch (err: unknown) {
      console.error("Exception in getClientAssessmentTrendData:", err);
      return {
        data: [],
        error: err instanceof Error ? err.message : "Failed to fetch trend data",
      };
    }
  }
);
