"use client";

import { createClient } from "@/lib/supabase/client";
import {
  AssessmentCalculationResult,
  AssessmentOption,
  AssessmentQuestion,
  AssessmentTemplate,
} from "@/type/assessment";
import { calculateAssessmentSubmission } from "@/util/assessment-scoring";

export type MutationResult<T = void> = {
  success: boolean;
  data?: T;
  error: string | null;
};

/**
 * Creates a new assessment template along with its questions.
 */
export async function createAssessmentTemplate(input: {
  title: string;
  description?: string | null;
  instructions?: string | null;
  category: string;
  estimatedMinutes?: number;
  calculationType: string;
  formula?: string | null;
  categories: any[];
  globalRanges: any[];
  questions: {
    question_order: number;
    prompt: string;
    description?: string | null;
    question_type: string;
    subscale_id?: string | null;
    is_required: boolean;
    options: AssessmentOption[];
    critical_alert_threshold?: number | null;
  }[];
}): Promise<MutationResult<{ id: string }>> {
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
      error: "Only practitioners or admins can create assessment templates.",
    };
  }

  // Insert template
  const { data: template, error: templateError } = await supabase
    .from("assessment_template")
    .insert({
      practitioner_id: profile.id,
      title: input.title,
      description: input.description || null,
      instructions: input.instructions || null,
      category: input.category,
      is_system: false,
      estimated_minutes: input.estimatedMinutes || 5,
      calculation_type: input.calculationType,
      formula: input.formula || null,
      categories: input.categories || [],
      global_ranges: input.globalRanges || [],
      status: "ACTIVE",
    })
    .select("id")
    .single();

  if (templateError || !template) {
    console.error("Failed to insert template:", templateError);
    return {
      success: false,
      error: templateError?.message || "Failed to create assessment template.",
    };
  }

  // Insert questions
  if (input.questions && input.questions.length > 0) {
    const questionsToInsert = input.questions.map((q, idx) => ({
      template_id: template.id,
      question_order: q.question_order || idx + 1,
      prompt: q.prompt,
      description: q.description || null,
      question_type: q.question_type || "LIKERT",
      subscale_id: q.subscale_id || null,
      is_required: q.is_required ?? true,
      options: q.options || [],
      critical_alert_threshold: q.critical_alert_threshold || null,
    }));

    const { error: questionsError } = await supabase
      .from("assessment_question")
      .insert(questionsToInsert);

    if (questionsError) {
      console.error("Failed to insert questions:", questionsError);
      return {
        success: false,
        error: "Template created, but questions failed to save.",
      };
    }
  }

  return { success: true, data: { id: template.id }, error: null };
}

/**
 * Updates an existing custom assessment template and updates its questions.
 */
export async function updateAssessmentTemplate(
  templateId: string,
  input: {
    title: string;
    description?: string | null;
    instructions?: string | null;
    category: string;
    estimatedMinutes?: number;
    calculationType: string;
    formula?: string | null;
    categories: any[];
    globalRanges: any[];
    questions: {
      id?: string;
      question_order: number;
      prompt: string;
      description?: string | null;
      question_type: string;
      subscale_id?: string | null;
      is_required: boolean;
      options: AssessmentOption[];
      critical_alert_threshold?: number | null;
    }[];
  }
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

  if (!profile || (profile.role !== "PRACTITIONER" && profile.role !== "ADMIN")) {
    return {
      success: false,
      error: "Only practitioners or administrators can update assessments.",
    };
  }

  // Check if system template: Admins are permitted to update system templates
  const { data: existing } = await supabase
    .from("assessment_template")
    .select("is_system, practitioner_id")
    .eq("id", templateId)
    .single();

  if (existing?.is_system && profile.role !== "ADMIN") {
    return {
      success: false,
      error: "Standard clinical templates (PHQ-9, DASS-21) can only be modified by clinic administrators.",
    };
  }

  const { error: templateError } = await supabase
    .from("assessment_template")
    .update({
      title: input.title,
      description: input.description || null,
      instructions: input.instructions || null,
      category: input.category,
      estimated_minutes: input.estimatedMinutes || 5,
      calculation_type: input.calculationType,
      formula: input.formula || null,
      categories: input.categories || [],
      global_ranges: input.globalRanges || [],
      updated_at: new Date().toISOString(),
    })
    .eq("id", templateId);

  if (templateError) {
    return { success: false, error: templateError.message };
  }

  // Safely sync questions without breaking foreign key references
  if (input.questions && input.questions.length > 0) {
    const existingQIds = input.questions
      .map((q) => q.id)
      .filter((id): id is string => Boolean(id));

    // Delete removed questions
    if (existingQIds.length > 0) {
      await supabase
        .from("assessment_question")
        .delete()
        .eq("template_id", templateId)
        .not("id", "in", `(${existingQIds.join(",")})`);
    }

    const questionsToUpsert = input.questions.map((q, idx) => ({
      ...(q.id ? { id: q.id } : {}),
      template_id: templateId,
      question_order: q.question_order || idx + 1,
      prompt: q.prompt,
      description: q.description || null,
      question_type: q.question_type || "LIKERT",
      subscale_id: q.subscale_id || null,
      is_required: q.is_required ?? true,
      options: q.options || [],
      critical_alert_threshold: q.critical_alert_threshold || null,
    }));

    const { error: questionsError } = await supabase
      .from("assessment_question")
      .upsert(questionsToUpsert);

    if (questionsError) {
      return { success: false, error: questionsError.message };
    }
  }

  return { success: true, error: null };
}

/**
 * Assigns an assessment to a client.
 */
export async function assignAssessment(input: {
  templateId: string;
  clientId: string;
  caseId?: string | null;
  appointmentId?: string | null;
  dueDate?: string | null;
  practitionerNotes?: string | null;
}): Promise<MutationResult<{ id: string }>> {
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

  if (!profile || (profile.role !== "PRACTITIONER" && profile.role !== "ADMIN")) {
    return {
      success: false,
      error: "Only practitioners or admins can assign assessments.",
    };
  }

  // Verify clinical access: Practitioner/Admin must have an active/past case or appointment with this client
  const [caseRes, apptRes] = await Promise.all([
    supabase
      .from("case")
      .select("id")
      .eq("practitioner_id", profile.id)
      .eq("client_id", input.clientId)
      .limit(1)
      .maybeSingle(),
    supabase
      .from("appointment")
      .select("id")
      .eq("practitioner_id", profile.id)
      .eq("client_id", input.clientId)
      .limit(1)
      .maybeSingle(),
  ]);

  const hasAccess = Boolean(caseRes.data?.id || apptRes.data?.id);
  if (!hasAccess) {
    return {
      success: false,
      error: "You can only assign assessments to clients you have an active or past case or appointment with.",
    };
  }

  const { data: assignment, error: assignError } = await supabase
    .from("assessment_assignment")
    .insert({
      template_id: input.templateId,
      practitioner_id: profile.id,
      client_id: input.clientId,
      case_id: input.caseId || null,
      appointment_id: input.appointmentId || null,
      due_date: input.dueDate || null,
      practitioner_notes: input.practitionerNotes || null,
      status: "ASSIGNED",
    })
    .select("id")
    .single();

  if (assignError || !assignment) {
    const errorMsg =
      assignError?.message ||
      (assignError as any)?.details ||
      (assignError as any)?.hint ||
      "Failed to assign assessment.";
    console.error("Assignment error:", {
      message: assignError?.message,
      code: (assignError as any)?.code,
      details: (assignError as any)?.details,
      hint: (assignError as any)?.hint,
      errorMsg,
    });
    return {
      success: false,
      error: errorMsg,
    };
  }

  return { success: true, data: { id: assignment.id }, error: null };
}

/**
 * Submits client responses to an assessment, runs the scoring engine, and logs response items.
 */
export async function submitAssessmentResponse(input: {
  assignmentId: string;
  answers: Record<
    string,
    {
      selectedOptionIndex?: number | null;
      selectedOptionLabel?: string | null;
      score: number;
      textResponse?: string | null;
      subscaleId?: string | null;
    }
  >;
}): Promise<MutationResult<{ responseId: string; result: AssessmentCalculationResult }>> {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "Authentication required." };
  }

  // 1. Fetch assignment and template details
  const { data: assignment, error: assignmentError } = await supabase
    .from("assessment_assignment")
    .select(
      `
      id,
      template_id,
      client_id,
      status,
      template:assessment_template (
        id,
        title,
        calculation_type,
        formula,
        categories,
        global_ranges
      )
    `
    )
    .eq("id", input.assignmentId)
    .single();

  if (assignmentError || !assignment) {
    return { success: false, error: "Assessment assignment not found." };
  }

  if (assignment.status === "SUBMITTED" || assignment.status === "REVIEWED") {
    return {
      success: false,
      error: "This assessment has already been submitted.",
    };
  }

  // 2. Fetch template questions
  const { data: questions, error: questionsError } = await supabase
    .from("assessment_question")
    .select("*")
    .eq("template_id", assignment.template_id)
    .order("question_order", { ascending: true });

  if (questionsError || !questions) {
    return { success: false, error: "Failed to retrieve assessment questions." };
  }

  // 3. Compute score and evaluations
  const template = assignment.template as unknown as AssessmentTemplate;
  const calculationResult = calculateAssessmentSubmission(
    template,
    questions as AssessmentQuestion[],
    input.answers
  );

  // 4. Insert response record
  const { data: responseRecord, error: responseError } = await supabase
    .from("assessment_response")
    .insert({
      assignment_id: input.assignmentId,
      total_score: calculationResult.totalScore,
      category_scores: calculationResult.categoryScores,
      severity_level:
        calculationResult.severity?.severity?.toUpperCase() || "NORMAL",
      interpretation_summary: calculationResult.interpretationSummary,
      has_critical_flag: calculationResult.hasCriticalFlag,
      critical_flags_detail: calculationResult.criticalFlags,
      share_with_client: false, // Default clinician-controlled per aligned design
      submitted_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (responseError || !responseRecord) {
    console.error("Error creating assessment response:", {
      message: responseError?.message,
      code: (responseError as any)?.code,
      details: (responseError as any)?.details,
      hint: (responseError as any)?.hint,
    });
    return {
      success: false,
      error: responseError?.message || "Failed to submit assessment response.",
    };
  }

  // 5. Insert itemized response rows
  const itemsToInsert = questions.map((q) => {
    const ans = input.answers[q.id];
    return {
      response_id: responseRecord.id,
      question_id: q.id,
      selected_option_index: ans?.selectedOptionIndex ?? null,
      selected_option_label: ans?.selectedOptionLabel ?? null,
      score_awarded: ans?.score ?? 0,
      text_response: ans?.textResponse ?? null,
      subscale_id: q.subscale_id || null,
    };
  });

  const { error: itemsError } = await supabase
    .from("assessment_response_item")
    .insert(itemsToInsert);

  if (itemsError) {
    console.error("Error inserting response items:", itemsError);
  }

  // 6. Update assignment status to SUBMITTED
  await supabase
    .from("assessment_assignment")
    .update({
      status: "SUBMITTED",
      completed_at: new Date().toISOString(),
    })
    .eq("id", input.assignmentId);

  return {
    success: true,
    data: { responseId: responseRecord.id, result: calculationResult },
    error: null,
  };
}

/**
 * Practitioner reviews assessment submission, adds clinical feedback, and toggles client sharing.
 */
export async function reviewAssessmentSubmission(input: {
  responseId: string;
  feedback?: string | null;
  shareWithClient: boolean;
}): Promise<MutationResult> {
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

  if (!profile || (profile.role !== "PRACTITIONER" && profile.role !== "ADMIN")) {
    return {
      success: false,
      error: "Only practitioners or admins can review assessment submissions.",
    };
  }

  // Update response record
  const { data: response, error: updateError } = await supabase
    .from("assessment_response")
    .update({
      practitioner_feedback: input.feedback || null,
      share_with_client: input.shareWithClient,
      reviewed_at: new Date().toISOString(),
      reviewed_by: profile.id,
    })
    .eq("id", input.responseId)
    .select("assignment_id")
    .single();

  if (updateError || !response) {
    return { success: false, error: updateError?.message || "Failed to update review." };
  }

  // Update assignment status to REVIEWED
  await supabase
    .from("assessment_assignment")
    .update({
      status: "REVIEWED",
    })
    .eq("id", response.assignment_id);

  return { success: true, error: null };
}
