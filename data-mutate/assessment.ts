"use client";

import { createClient } from "@/lib/supabase/client";
import {
  AssessmentCalculationResult,
  AssessmentOption,
  AssessmentQuestion,
  AssessmentTemplate,
} from "@/type/assessment";
import { calculateAssessmentSubmission } from "@/util/assessment-scoring";
import { createInAppNotification } from "./notification";
import { NotificationType } from "@/type/notification";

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

  // Dispatch in-app notification to client
  try {
    const { data: templateData } = await supabase
      .from("assessment_template")
      .select("title")
      .eq("id", input.templateId)
      .single();

    const assessmentTitle = templateData?.title || "Clinical Assessment";

    await createInAppNotification({
      userId: input.clientId,
      title: "New Assessment Assigned",
      message: `Your practitioner has assigned you the "${assessmentTitle}" questionnaire. Please complete it when convenient.`,
      notificationType: NotificationType.ASSESSMENT,
      link: `/portal/assessments/${assignment.id}/take`,
    });
  } catch (notifErr) {
    console.error(
      "Failed to dispatch assessment assignment notification to client:",
      notifErr,
    );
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

  // 7. Dispatch in-app notification to practitioner
  try {
    const { data: assignmentData } = await supabase
      .from("assessment_assignment")
      .select(`
        practitioner_id,
        template:assessment_template(title),
        client:user_profile!assessment_assignment_client_id_fkey(first_name, last_name)
      `)
      .eq("id", input.assignmentId)
      .single();

    if (assignmentData?.practitioner_id) {
      const client = assignmentData.client as any;
      const clientName = client
        ? `${client.first_name || ""} ${client.last_name || ""}`.trim() || "Client"
        : "A client";
      const title = (assignmentData.template as any)?.title || "Assessment";
      const isCritical = calculationResult.hasCriticalFlag;

      await createInAppNotification({
        userId: assignmentData.practitioner_id,
        title: isCritical
          ? "CRITICAL ALERT: Assessment Submitted"
          : "Assessment Completed",
        message: `${clientName} has completed "${title}". ${
          isCritical
            ? "Critical response items flagged for immediate review."
            : "Review responses and clinical interpretation."
        }`,
        notificationType: NotificationType.ASSESSMENT,
        link: `/dashboard/assessments/submissions/${responseRecord.id}`,
      });
    }
  } catch (notifErr) {
    console.error(
      "Failed to dispatch assessment completion notification to practitioner:",
      notifErr,
    );
  }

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

  // If practitioner chose to share feedback with client, dispatch notification
  if (input.shareWithClient) {
    try {
      const { data: assignmentData } = await supabase
        .from("assessment_assignment")
        .select(`
          client_id,
          template:assessment_template(title)
        `)
        .eq("id", response.assignment_id)
        .single();

      if (assignmentData?.client_id) {
        const title =
          (assignmentData.template as any)?.title || "Clinical Assessment";
        await createInAppNotification({
          userId: assignmentData.client_id,
          title: "Assessment Feedback Available",
          message: `Your practitioner has reviewed your "${title}" assessment and shared clinical feedback.`,
          notificationType: NotificationType.ASSESSMENT,
          link: "/portal/assessments",
        });
      }
    } catch (notifErr) {
      console.error(
        "Failed to dispatch review notification to client:",
        notifErr,
      );
    }
  }

  return { success: true, error: null };
}


/**
 * Cancels a pending assessment assignment if the client has not answered yet.
 */
export async function cancelAssessmentAssignment(input: {
  assignmentId: string;
  reason?: string | null;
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
      error: "Only practitioners or admins can cancel assessments.",
    };
  }

  // 1. Fetch assignment details
  const { data: assignment, error: fetchError } = await supabase
    .from("assessment_assignment")
    .select(`
      id,
      practitioner_id,
      client_id,
      status,
      template:assessment_template(title)
    `)
    .eq("id", input.assignmentId)
    .single();

  if (fetchError || !assignment) {
    return { success: false, error: "Assessment assignment not found." };
  }

  // Clinician permission check: only the assigning clinician or admin can cancel
  if (profile.role !== "ADMIN" && assignment.practitioner_id !== profile.id) {
    return {
      success: false,
      error: "You can only cancel assessments that you assigned.",
    };
  }

  // Verify the client has not answered yet
  if (assignment.status === "SUBMITTED" || assignment.status === "REVIEWED") {
    return {
      success: false,
      error: "Cannot cancel an assessment that has already been answered and submitted by the client.",
    };
  }

  if (assignment.status === "CANCELLED") {
    return {
      success: false,
      error: "This assessment assignment is already cancelled.",
    };
  }

  // 2. Update status to CANCELLED
  const { error: updateError } = await supabase
    .from("assessment_assignment")
    .update({
      status: "CANCELLED",
      practitioner_notes: input.reason
        ? `[Cancelled] ${input.reason}`
        : "[Cancelled by clinician]",
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.assignmentId);

  if (updateError) {
    console.error("Failed to cancel assessment assignment:", updateError);
    return {
      success: false,
      error: updateError.message || "Failed to cancel assessment assignment.",
    };
  }

  // 3. Dispatch in-app notification to the client
  try {
    const title = (assignment.template as any)?.title || "Assessment";
    await createInAppNotification({
      userId: assignment.client_id,
      title: "Assessment Assignment Cancelled",
      message: `Your practitioner has cancelled the "${title}" questionnaire assignment.`,
      notificationType: NotificationType.ASSESSMENT,
      link: "/portal/assessments",
    });
  } catch (notifErr) {
    console.error("Failed to dispatch cancellation notification to client:", notifErr);
  }

  return { success: true, error: null };
}
