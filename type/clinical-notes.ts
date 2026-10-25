import { z } from "zod";

export type ClinicalNoteItem = {
  id: string;
  appointment_id: string;
  practitioner_id: string;
  note_title: string | null;
  subjective: string | null;
  objective: string | null;
  assessment: string | null;
  plan: string | null;
  additional: string | null;
  is_locked: boolean;
  locked_at: string | null;
  created_at: string;
  updated_at: string;
  appointment?: {
    id: string;
    appointment_date: string;
    start_time: string;
    end_time: string;
    case_id: string | null;
    service?: {
      service_name: string;
    } | null;
    service_mode?: {
      service_method: string;
    } | null;
  } | null;
};

export const soapNoteSchema = z.object({
  appointmentId: z.string().uuid("Invalid appointment ID"),
  noteTitle: z.string().trim().max(150).optional().nullable(),
  subjective: z.string().optional().nullable(),
  objective: z.string().optional().nullable(),
  assessment: z.string().optional().nullable(),
  plan: z.string().optional().nullable(),
  additional: z.string().optional().nullable(),
});

export type SoapNoteFormValues = z.infer<typeof soapNoteSchema>;
