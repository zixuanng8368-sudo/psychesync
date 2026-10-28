import { z } from "zod";
import { UserProfile } from "./clients";

export type CalculationType =
  | "TOTAL_SUM"
  | "SUBSCALE_ONLY"
  | "CUSTOM_FORMULA"
  | "AVERAGE_SCORE";

export type AssessmentInstrumentCategory =
  | "DEPRESSION"
  | "ANXIETY"
  | "STRESS"
  | "INTAKE"
  | "GENERAL"
  | "CUSTOM";

export type QuestionType =
  | "LIKERT"
  | "SINGLE_CHOICE"
  | "MULTIPLE_CHOICE"
  | "TEXT"
  | "BOOLEAN";

export type AssignmentStatus =
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "REVIEWED"
  | "EXPIRED"
  | "CANCELLED";

export type SeverityLevel =
  | "normal"
  | "mild"
  | "moderate"
  | "severe"
  | "extremely_severe";

export interface AssessmentSeverityRange {
  min: number;
  max: number;
  label: string;
  severity: SeverityLevel;
  description?: string;
}

export interface AssessmentSubscaleCategory {
  id: string; // e.g. 'depression', 'anxiety', 'cat1'
  name: string; // e.g. 'Depression', 'Category 1'
  aggregation: "SUM" | "AVERAGE";
  multiplier?: number; // e.g. 2 for DASS-21
  ranges?: AssessmentSeverityRange[]; // independent cutoff brackets per subscale
}

export interface AssessmentOption {
  label: string;
  score: number;
  flag_critical?: boolean;
}

export interface AssessmentQuestion {
  id: string;
  template_id: string;
  question_order: number;
  prompt: string;
  description?: string | null;
  question_type: QuestionType;
  subscale_id?: string | null;
  is_required: boolean;
  options: AssessmentOption[];
  critical_alert_threshold?: number | null;
  created_at: string;
  updated_at: string;
}

export interface AssessmentTemplate {
  id: string;
  practitioner_id: string | null;
  title: string;
  description: string | null;
  instructions: string | null;
  category: AssessmentInstrumentCategory;
  is_system: boolean;
  estimated_minutes: number;
  calculation_type: CalculationType;
  formula: string | null;
  categories: AssessmentSubscaleCategory[];
  global_ranges: AssessmentSeverityRange[];
  status: "ACTIVE" | "DRAFT" | "ARCHIVED";
  created_at: string;
  updated_at: string;
  questions?: AssessmentQuestion[];
  question_count?: number;
  creator?: {
    id: string;
    role: string;
    first_name?: string | null;
    last_name?: string | null;
  } | null;
}

export interface AssessmentAssignment {
  id: string;
  template_id: string;
  practitioner_id: string;
  client_id: string;
  case_id: string | null;
  appointment_id: string | null;
  status: AssignmentStatus;
  due_date: string | null;
  practitioner_notes: string | null;
  assigned_at: string;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  template?: AssessmentTemplate;
  client?: {
    id: string;
    first_name: string;
    middle_name?: string | null;
    last_name: string;
    email?: string | null;
    image?: string | null;
    phone_number?: string | null;
  } | null;
  practitioner?: {
    id: string;
    first_name: string;
    middle_name?: string | null;
    last_name: string;
    email?: string | null;
    image?: string | null;
  } | null;
  response?: AssessmentResponse | null;
}

export interface CriticalFlagItem {
  question_id: string;
  prompt: string;
  selected_label: string;
  score: number;
}

export interface AssessmentResponseItem {
  id: string;
  response_id: string;
  question_id: string;
  selected_option_index: number | null;
  selected_option_label: string | null;
  score_awarded: number;
  text_response: string | null;
  subscale_id: string | null;
  created_at: string;
  question?: AssessmentQuestion;
}

export interface AssessmentResponse {
  id: string;
  assignment_id: string;
  total_score: number;
  category_scores: Record<string, number>;
  severity_level: SeverityLevel;
  interpretation_summary: string | null;
  has_critical_flag: boolean;
  critical_flags_detail: CriticalFlagItem[];
  share_with_client: boolean;
  practitioner_feedback: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  submitted_at: string;
  created_at: string;
  updated_at: string;
  items?: AssessmentResponseItem[];
  assignment?: AssessmentAssignment;
}

export interface AssessmentCalculationResult {
  totalScore: number;
  categoryScores: Record<string, number>;
  severity: AssessmentSeverityRange | null;
  hasCriticalFlag: boolean;
  criticalFlags: CriticalFlagItem[];
  interpretationSummary: string;
}

export interface AssessmentTrendDataPoint {
  assignmentId: string;
  date: string;
  timestamp: number;
  assessmentTitle: string;
  totalScore: number;
  severityLevel: SeverityLevel;
  severityLabel: string;
  categoryScores: Record<string, number>;
}

// Zod Validation Schemas
export const optionSchema = z.object({
  label: z.string().min(1, "Option label is required"),
  score: z.number(),
  flag_critical: z.boolean().optional(),
});

export const questionInputSchema = z.object({
  id: z.string().optional(),
  question_order: z.number().int().min(1),
  prompt: z.string().min(1, "Question prompt is required"),
  description: z.string().optional().nullable(),
  question_type: z.enum(["LIKERT", "SINGLE_CHOICE", "MULTIPLE_CHOICE", "TEXT", "BOOLEAN"]),
  subscale_id: z.string().optional().nullable(),
  is_required: z.boolean().default(true),
  options: z.array(optionSchema).default([]),
  critical_alert_threshold: z.number().optional().nullable(),
});

export const severityRangeSchema = z.object({
  min: z.number(),
  max: z.number(),
  label: z.string().min(1, "Severity label is required"),
  severity: z.enum(["normal", "mild", "moderate", "severe", "extremely_severe"]),
  description: z.string().optional(),
});

export const categorySchema = z.object({
  id: z.string().min(1, "Category key is required"),
  name: z.string().min(1, "Category name is required"),
  aggregation: z.enum(["SUM", "AVERAGE"]),
  multiplier: z.number().default(1),
  ranges: z.array(severityRangeSchema).optional(),
});

export const templateUpsertSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().optional().nullable(),
  instructions: z.string().optional().nullable(),
  category: z.enum(["DEPRESSION", "ANXIETY", "STRESS", "INTAKE", "GENERAL", "CUSTOM"]),
  estimated_minutes: z.number().int().min(1).default(5),
  calculation_type: z.enum(["TOTAL_SUM", "SUBSCALE_ONLY", "CUSTOM_FORMULA", "AVERAGE_SCORE"]),
  formula: z.string().optional().nullable(),
  categories: z.array(categorySchema).default([]),
  global_ranges: z.array(severityRangeSchema).default([]),
  questions: z.array(questionInputSchema).min(1, "At least one question is required"),
});

export const assignAssessmentSchema = z.object({
  templateId: z.string().uuid("Invalid template ID"),
  clientId: z.string().uuid("Invalid client ID"),
  caseId: z.string().uuid("Invalid case ID").optional().nullable(),
  appointmentId: z.string().uuid("Invalid appointment ID").optional().nullable(),
  dueDate: z.string().optional().nullable(),
  practitionerNotes: z.string().optional().nullable(),
});

export const submitAssessmentResponseSchema = z.object({
  assignmentId: z.string().uuid("Invalid assignment ID"),
  answers: z.record(
    z.string(),
    z.object({
      selectedOptionIndex: z.number().int().nullable().optional(),
      selectedOptionLabel: z.string().nullable().optional(),
      score: z.number(),
      textResponse: z.string().nullable().optional(),
      subscaleId: z.string().nullable().optional(),
    })
  ),
});

export const reviewAssessmentSchema = z.object({
  responseId: z.string().uuid("Invalid response ID"),
  feedback: z.string().optional().nullable(),
  shareWithClient: z.boolean().default(false),
});
