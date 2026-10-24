"use server";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DayAvailability, DAYS_OF_WEEK } from "@/type/availability";
import { revalidatePath } from "next/cache";

export async function updatePractitionerAvailability(
  days: DayAvailability[],
): Promise<{ success: boolean; error?: string }> {
  try {
    const { userProfileId } = await requireRole(["PRACTITIONER"]);
    const supabase = await createClient();

    // Validate days & time inputs
    for (const item of days) {
      if (!DAYS_OF_WEEK.includes(item.day_of_week)) {
        return {
          success: false,
          error: `Invalid day of week: ${item.day_of_week}`,
        };
      }

      if (item.is_available) {
        if (!item.start_time || !item.end_time) {
          return {
            success: false,
            error: `Please set both start and end times for ${item.day_of_week}.`,
          };
        }

        if (item.start_time >= item.end_time) {
          return {
            success: false,
            error: `Start time must be earlier than end time for ${item.day_of_week}.`,
          };
        }
      }
    }

    // 1. Remove previous availability rules for this practitioner
    const { error: deleteError } = await supabase
      .from("availability")
      .delete()
      .eq("practitioner_id", userProfileId);

    if (deleteError) {
      console.error("Failed to delete previous availability:", deleteError);
      return {
        success: false,
        error: "Failed to update availability schedule. Please try again.",
      };
    }

    // 2. Insert records for all enabled days
    const activeDays = days.filter((d) => d.is_available);

    if (activeDays.length > 0) {
      const recordsToInsert = activeDays.map((d) => ({
        practitioner_id: userProfileId,
        day_of_week: d.day_of_week,
        start_time: `${d.start_time}:00`,
        end_time: `${d.end_time}:00`,
      }));

      const { error: insertError } = await supabase
        .from("availability")
        .insert(recordsToInsert);

      if (insertError) {
        console.error("Failed to insert new availability:", insertError);
        return {
          success: false,
          error: "Failed to save availability records. Please try again.",
        };
      }
    }

    revalidatePath("/dashboard/settings");
    return { success: true };
  } catch (error: unknown) {
    console.error("Error in updatePractitionerAvailability:", error);
    const message =
      error instanceof Error ? error.message : "Failed to update availability";
    return { success: false, error: message };
  }
}
