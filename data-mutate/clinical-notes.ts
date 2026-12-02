import "server-only";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { SoapNoteFormValues } from "@/type/clinical-notes";

export type MutationResult<T = void> = {
  success: boolean;
  data?: T;
  error: string | null;
};

/**
 * Saves or updates a draft SOAP clinical note for an appointment.
 * Cannot overwrite notes that are already signed and locked.
 */
export async function saveClinicalNoteDraft(
  input: SoapNoteFormValues,
): Promise<MutationResult<{ id: string }>> {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);
  const supabase = await createClient();
  const profile = { id: userProfileId };

  // Check if a note already exists for this appointment
  const { data: existingNote } = await supabase
    .from("clinical_notes")
    .select("id, is_locked")
    .eq("appointment_id", input.appointmentId)
    .maybeSingle();

  if (existingNote?.is_locked) {
    return {
      success: false,
      error:
        "This note is already signed and locked. It cannot be modified to preserve legal compliance.",
    };
  }

  const cleanTitle = input.noteTitle?.trim();
  if (!cleanTitle) {
    return {
      success: false,
      error: "Note title is required. Please provide a title or clinical focus for this note.",
    };
  }

  const payload = {
    note_title: cleanTitle,
    subjective: input.subjective?.trim() || null,
    objective: input.objective?.trim() || null,
    assessment: input.assessment?.trim() || null,
    plan: input.plan?.trim() || null,
    additional: input.additional?.trim() || null,
    updated_at: new Date().toISOString(),
  };

  if (existingNote) {
    const { error: updateError } = await supabase
      .from("clinical_notes")
      .update(payload)
      .eq("id", existingNote.id)
      .eq("practitioner_id", profile.id);

    if (updateError) {
      console.error("Failed to update clinical note draft:", updateError);
      return { success: false, error: updateError.message };
    }

    return { success: true, data: { id: existingNote.id }, error: null };
  } else {
    const { data: insertData, error: insertError } = await supabase
      .from("clinical_notes")
      .insert({
        appointment_id: input.appointmentId,
        practitioner_id: profile.id,
        ...payload,
        is_locked: false,
        locked_at: null,
      })
      .select("id")
      .single();

    if (insertError) {
      console.error("Failed to insert clinical note draft:", insertError);
      return { success: false, error: insertError.message };
    }

    return { success: true, data: { id: insertData.id }, error: null };
  }
}

/**
 * Permanently signs and locks a clinical note.
 * Once locked, the note becomes immutable and read-only.
 */
export async function lockClinicalNote(
  noteId: string,
): Promise<MutationResult> {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);
  const supabase = await createClient();
  const profile = { id: userProfileId };

  const now = new Date().toISOString();

  const { error: lockError } = await supabase
    .from("clinical_notes")
    .update({
      is_locked: true,
      locked_at: now,
      updated_at: now,
    })
    .eq("id", noteId)
    .eq("practitioner_id", profile.id);

  if (lockError) {
    console.error("Failed to lock clinical note:", lockError);
    return { success: false, error: lockError.message };
  }

  return { success: true, error: null };
}
