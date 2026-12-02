import "server-only";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cache } from "react";
import { DayOfWeek } from "@/type/availability";

export interface PractitionerServiceItem {
  id: string;
  service_name: string;
  service_code: string;
  duration: number;
  price: number;
  is_active: boolean;
}

export interface PractitionerProfileRecord {
  practitioner_id: string;
  qualification: string | null;
  specialization: string | null;
  license_number: string | null;
  bio: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AvailabilityItem {
  id?: string;
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
}

export interface PractitionerRecord {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string | null;
  phone_number: string | null;
  image: string | null;
  created_at: string;
  practitioner_profile: PractitionerProfileRecord | PractitionerProfileRecord[] | null;
  practitioner_service?: Array<{
    service_id: string;
    service: PractitionerServiceItem | PractitionerServiceItem[] | null;
  }> | null;
  availability?: AvailabilityItem[] | null;
}

export interface PractitionerListParams {
  currentPage: number;
  pageSize: number;
  search: string;
}

export interface PractitionerListResult {
  practitioners: PractitionerRecord[];
  count: number;
}

export interface ClinicPractitionerMetrics {
  totalClinicians: number;
  uniqueSpecializations: number;
  scheduledPractitionersCount: number;
}

/**
 * Fetches clinic-wide practitioner KPIs (Total, Unique Specializations, Active Schedules).
 * Strictly isolated to server components.
 */
export const getPractitionerClinicMetrics = cache(
  async (): Promise<ClinicPractitionerMetrics> => {
    await requireRole(["ADMIN"]);
    const supabase = await createClient();

    const [totalRes, allProfilesRes, activeAvailRes] = await Promise.all([
      supabase
        .from("user_profile")
        .select("*", { count: "exact", head: true })
        .eq("role", "PRACTITIONER"),
      supabase.from("practitioner_profile").select("specialization"),
      supabase.from("availability").select("practitioner_id"),
    ]);

    const totalClinicians = totalRes.count ?? 0;
    const uniqueSpecializations = new Set(
      allProfilesRes.data
        ?.map((p) => p.specialization?.trim())
        .filter(Boolean),
    ).size;
    const scheduledPractitionersCount = new Set(
      activeAvailRes.data?.map((a) => a.practitioner_id),
    ).size;

    return {
      totalClinicians,
      uniqueSpecializations,
      scheduledPractitionersCount,
    };
  },
);

/**
 * Queries paginated practitioners list with profiles, authorized services, and availability.
 * Strictly isolated to server components.
 */
export async function getPractitionersList({
  currentPage,
  pageSize,
  search,
}: PractitionerListParams): Promise<PractitionerListResult> {
  await requireRole(["ADMIN"]);
  const supabase = await createClient();

  const from = (currentPage - 1) * pageSize;
  const to = from + pageSize - 1;
  const sanitizedSearch = search.trim().replace(/[,()]/g, "");

  let query = supabase
    .from("user_profile")
    .select(
      `
      id,
      first_name,
      middle_name,
      last_name,
      email,
      phone_number,
      image,
      created_at,
      practitioner_profile (
        practitioner_id,
        qualification,
        specialization,
        license_number,
        bio,
        created_at,
        updated_at
      ),
      practitioner_service (
        service_id,
        service (
          id,
          service_name,
          service_code,
          duration,
          price,
          is_active
        )
      ),
      availability (
        id,
        day_of_week,
        start_time,
        end_time
      )
    `,
      { count: "exact" },
    )
    .eq("role", "PRACTITIONER")
    .order("created_at", { ascending: false })
    .range(from, to);

  if (sanitizedSearch) {
    query = query.or(
      `first_name.ilike.%${sanitizedSearch}%,last_name.ilike.%${sanitizedSearch}%,email.ilike.%${sanitizedSearch}%`,
    );
  }

  const { data, count, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch practitioners: ${error.message}`);
  }

  return {
    practitioners: (data as unknown as PractitionerRecord[]) ?? [],
    count: count ?? 0,
  };
}

/**
 * Fetches all active services offered by the clinic for practitioner assignment.
 */
export const getActiveClinicServices = cache(async () => {
  await requireRole(["ADMIN"]);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("service")
    .select("id, service_name, service_code, duration, price")
    .eq("is_active", true)
    .order("service_name");

  if (error) {
    throw new Error(`Failed to fetch active services: ${error.message}`);
  }

  return data ?? [];
});


/**
 * Fetches lightweight practitioner options for reporting filters and selection dropdowns.
 */
export const getPractitionersDropdownOptions = cache(async () => {
  await requireRole(["ADMIN", "PRACTITIONER"]);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("user_profile")
    .select(`
      id,
      first_name,
      middle_name,
      last_name,
      email,
      practitioner_profile (
        specialization
      )
    `)
    .eq("role", "PRACTITIONER")
    .order("first_name", { ascending: true });

  if (error || !data) {
    console.error("Failed to load practitioners dropdown options:", error);
    return [];
  }

  return data.map((p) => {
    const prof = Array.isArray(p.practitioner_profile)
      ? p.practitioner_profile[0]
      : p.practitioner_profile;
    const name = [p.first_name, p.middle_name, p.last_name]
      .filter(Boolean)
      .join(" ");

    return {
      id: p.id,
      name,
      email: p.email,
      specialization: prof?.specialization ?? null,
    };
  });
});

/**
 * Fetches the currently authenticated practitioner's clinical credentials and bio.
 */
export const getMyPractitionerProfile = cache(async () => {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("practitioner_profile")
    .select("qualification, specialization, license_number, bio")
    .eq("practitioner_id", userProfileId)
    .maybeSingle();

  if (error) {
    console.error("Failed to fetch practitioner profile:", error);
    return {
      qualification: "",
      specialization: "",
      license_number: "",
      bio: "",
    };
  }

  return {
    qualification: data?.qualification ?? "",
    specialization: data?.specialization ?? "",
    license_number: data?.license_number ?? "",
    bio: data?.bio ?? "",
  };
});
