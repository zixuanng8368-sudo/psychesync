import { z } from "zod";
import { UserProfile } from "./clients";

export type CaseStatus = "OPEN" | "CLOSED";

export type CaseMilestoneStage =
  | "INTAKE"
  | "ACTIVE_INTERVENTION"
  | "MAINTENANCE"
  | "DISCHARGE";

export type CaseItem = {
  id: string;
  client_id: string;
  practitioner_id: string;
  case_title: string;
  case_description: string | null;
  diagnosis: string | null;
  treatment_plan: string | null;
  case_status: CaseStatus;
  opened_date: string;
  closed_date: string | null;
  created_at: string;
  updated_at: string;
  client?: Pick<
    UserProfile,
    "id" | "first_name" | "middle_name" | "last_name" | "email" | "image" | "phone_number"
  > | null;
  practitioner?: Pick<
    UserProfile,
    "id" | "first_name" | "middle_name" | "last_name" | "email" | "image"
  > | null;
  total_appointments?: number;
  completed_appointments?: number;
  latest_appointment_date?: string | null;
};

export type CaseProgressStats = {
  totalSessions: number;
  completedSessions: number;
  cancelledSessions: number;
  noShowSessions: number;
  upcomingSessions: number;
  attendanceRate: number;
  weeksActive: number;
  milestoneStage: CaseMilestoneStage;
};

export type CaseAppointmentSummary = {
  id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  appointment_status: string;
  service_method?: string;
  service_name?: string;
  clinical_note?: {
    id: string;
    note_title: string | null;
    is_locked: boolean;
    locked_at: string | null;
    updated_at: string;
  } | null;
};

// Validation schemas
export const createCaseSchema = z.object({
  clientId: z.string().uuid("Invalid client ID"),
  caseTitle: z
    .string()
    .trim()
    .min(3, "Case title must be at least 3 characters")
    .max(150, "Case title cannot exceed 150 characters"),
  caseDescription: z.string().trim().optional().nullable(),
  diagnosis: z.string().optional().nullable(),
  treatmentPlan: z.string().optional().nullable(),
  openedDate: z.string().optional(),
});

export type CreateCaseInput = z.infer<typeof createCaseSchema>;

export const updateCaseSchema = z.object({
  caseId: z.string().uuid("Invalid case ID"),
  caseTitle: z
    .string()
    .trim()
    .min(3, "Case title must be at least 3 characters")
    .max(150, "Case title cannot exceed 150 characters")
    .optional(),
  caseDescription: z.string().trim().optional().nullable(),
  diagnosis: z.string().optional().nullable(),
  treatmentPlan: z.string().optional().nullable(),
});

export type UpdateCaseInput = z.infer<typeof updateCaseSchema>;

export const closeCaseSchema = z.object({
  caseId: z.string().uuid("Invalid case ID"),
  closureReason: z.string().min(1, "Closure reason is required"),
  dischargeSummary: z
    .string()
    .trim()
    .min(5, "Discharge summary must be at least 5 characters"),
  closedDate: z.string().optional(),
});

export type CloseCaseInput = z.infer<typeof closeCaseSchema>;

export const moveAppointmentSchema = z.object({
  appointmentId: z.string().uuid("Invalid appointment ID"),
  targetCaseId: z.string().uuid("Invalid target case ID").nullable(),
});

export type MoveAppointmentInput = z.infer<typeof moveAppointmentSchema>;
