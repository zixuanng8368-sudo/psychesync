"use client";

import { createClient } from "@/lib/supabase/client";
import { createInAppNotification } from "./notification";
import { NotificationType } from "@/type/notification";
import {
  CloseCaseInput,
  CreateCaseInput,
  MoveAppointmentInput,
  UpdateCaseInput,
} from "@/type/case";

export type MutationResult<T = void> = {
  success: boolean;
  data?: T;
  error: string | null;
};

/**
 * Creates a new clinical case for a client.
 */
export async function createCase(
  input: CreateCaseInput,
): Promise<MutationResult<{ id: string }>> {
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
      error: "Only practitioners can create clinical cases.",
    };
  }

  const today = new Date().toISOString().split("T")[0];

  const { data, error } = await supabase
    .from("case")
    .insert({
      client_id: input.clientId,
      practitioner_id: profile.id,
      case_title: input.caseTitle.trim(),
      case_description: input.caseDescription?.trim() || null,
      diagnosis: input.diagnosis || null,
      treatment_plan: input.treatmentPlan || null,
      case_status: "OPEN",
      opened_date: input.openedDate || today,
      closed_date: null,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Failed to create case:", error);
    return { success: false, error: error.message };
  }

  return { success: true, data: { id: data.id }, error: null };
}

/**
 * Updates an active case's diagnosis, treatment plan, title, or description.
 * Adheres to Irreversible Case Lock: Cannot modify closed cases.
 */
export async function updateCase(
  input: UpdateCaseInput,
): Promise<MutationResult> {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Authentication required." };
  }

  const { data: profile } = await supabase
    .from("user_profile")
    .select("id, role")
    .eq("user_id", user.id)
    .single();

  if (!profile || profile.role !== "PRACTITIONER") {
    return {
      success: false,
      error: "Only practitioners can modify clinical cases.",
    };
  }

  // Check if case is closed
  const { data: existingCase, error: fetchError } = await supabase
    .from("case")
    .select("case_status")
    .eq("id", input.caseId)
    .eq("practitioner_id", profile.id)
    .single();

  if (fetchError || !existingCase) {
    return { success: false, error: "Case not found." };
  }

  if (existingCase.case_status === "CLOSED") {
    return {
      success: false,
      error: "This case is closed and locked as read-only. Resuming care requires a new case.",
    };
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (input.caseTitle !== undefined) updates.case_title = input.caseTitle.trim();
  if (input.caseDescription !== undefined)
    updates.case_description = input.caseDescription?.trim() || null;
  if (input.diagnosis !== undefined) updates.diagnosis = input.diagnosis;
  if (input.treatmentPlan !== undefined)
    updates.treatment_plan = input.treatmentPlan;

  const { error: updateError } = await supabase
    .from("case")
    .update(updates)
    .eq("id", input.caseId)
    .eq("practitioner_id", profile.id);

  if (updateError) {
    console.error("Failed to update case:", updateError);
    return { success: false, error: updateError.message };
  }

  return { success: true, error: null };
}

/**
 * Closes and permanently discharges a case with discharge reason and summary.
 */
export async function closeCase(input: CloseCaseInput): Promise<MutationResult> {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Authentication required." };
  }

  const { data: profile } = await supabase
    .from("user_profile")
    .select("id, role")
    .eq("user_id", user.id)
    .single();

  if (!profile || profile.role !== "PRACTITIONER") {
    return {
      success: false,
      error: "Only practitioners can discharge clinical cases.",
    };
  }

  const { data: existingCase, error: fetchError } = await supabase
    .from("case")
    .select("client_id, case_description, case_status")
    .eq("id", input.caseId)
    .eq("practitioner_id", profile.id)
    .single();

  if (fetchError || !existingCase) {
    return { success: false, error: "Case not found." };
  }

  if (existingCase.case_status === "CLOSED") {
    return { success: false, error: "This case is already closed." };
  }

  const today = input.closedDate || new Date().toISOString().split("T")[0];
  const dischargeAppend = `\n\n--- CASE DISCHARGE (${today}) ---\nReason: ${input.closureReason}\nSummary: ${input.dischargeSummary.trim()}`;
  const updatedDesc = (existingCase.case_description || "") + dischargeAppend;

  const { error: closeError } = await supabase
    .from("case")
    .update({
      case_status: "CLOSED",
      closed_date: today,
      case_description: updatedDesc.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.caseId)
    .eq("practitioner_id", profile.id);

  if (closeError) {
    console.error("Failed to close case:", closeError);
    return { success: false, error: closeError.message };
  }

  // Notify client of case discharge
  try {
    if (existingCase.client_id) {
      await createInAppNotification({
        userId: existingCase.client_id,
        title: "Clinical Case Concluded",
        message: `Your clinical case has been discharged with status: Closed.`,
        notificationType: NotificationType.CASE,
        link: `/portal`,
      });
    }
  } catch (err) {
    console.error("Failed to dispatch case closure notification to client:", err);
  }

  return { success: true, error: null };
}

/**
 * Moves an appointment to a target case or unlinks it (targetCaseId = null).
 * Clinical notes automatically travel with the appointment.
 */
export async function moveAppointmentToCase(
  input: MoveAppointmentInput,
): Promise<MutationResult> {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Authentication required." };
  }

  const { data: profile } = await supabase
    .from("user_profile")
    .select("id, role")
    .eq("user_id", user.id)
    .single();

  if (!profile || profile.role !== "PRACTITIONER") {
    return {
      success: false,
      error: "Only practitioners can reassign appointments.",
    };
  }

  const { error: updateError } = await supabase
    .from("appointment")
    .update({ case_id: input.targetCaseId })
    .eq("id", input.appointmentId)
    .eq("practitioner_id", profile.id);

  if (updateError) {
    console.error("Failed to move appointment to case:", updateError);
    return { success: false, error: updateError.message };
  }

  return { success: true, error: null };
}
