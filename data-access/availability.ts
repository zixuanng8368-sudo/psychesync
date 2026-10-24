import "server-only";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  AvailabilityRecord,
  DayAvailability,
  DAYS_OF_WEEK,
} from "@/type/availability";

export async function getPractitionerAvailability(): Promise<DayAvailability[]> {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("availability")
    .select("id, practitioner_id, day_of_week, start_time, end_time")
    .eq("practitioner_id", userProfileId);

  if (error) {
    console.error("Failed to fetch practitioner availability:", error);
    // Return standard default working hours (Mon-Fri 09:00 - 17:00) if error
    return DAYS_OF_WEEK.map((day) => ({
      day_of_week: day,
      is_available: day !== "SATURDAY" && day !== "SUNDAY",
      start_time: "09:00",
      end_time: "17:00",
    }));
  }

  const records = (data as AvailabilityRecord[]) ?? [];

  return DAYS_OF_WEEK.map((day) => {
    const record = records.find((r) => r.day_of_week === day);
    if (record) {
      // Normalize time to "HH:mm"
      const cleanStart = record.start_time.includes("T")
        ? record.start_time.split("T")[1]
        : record.start_time;
      const cleanEnd = record.end_time.includes("T")
        ? record.end_time.split("T")[1]
        : record.end_time;

      const startTime = cleanStart.slice(0, 5) || "09:00";
      const endTime = cleanEnd.slice(0, 5) || "17:00";

      return {
        day_of_week: day,
        is_available: true,
        start_time: startTime,
        end_time: endTime,
      };
    }

    return {
      day_of_week: day,
      is_available: false,
      start_time: "09:00",
      end_time: "17:00",
    };
  });
}
