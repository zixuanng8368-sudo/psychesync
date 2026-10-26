import "server-only";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ServiceItem } from "@/type/service";

const VALID_PAGE_SIZES = [10, 20, 50, 100];
const DEFAULT_PAGE_SIZE = 10;

export interface GetServicesListParams {
  currentPage: number;
  pageSize?: number;
  search?: string;
}

export interface GetServicesListResult {
  services: ServiceItem[];
  count: number;
  error: string | null;
}

/**
 * Server-only data access for retrieving paginated services and exact total count.
 */
export async function getServicesList({
  currentPage,
  pageSize = DEFAULT_PAGE_SIZE,
  search = "",
}: GetServicesListParams): Promise<GetServicesListResult> {
  try {
    await requireRole(["ADMIN"]);
    const supabase = await createClient();

    const sanitizedSearch = search.trim().replace(/[,()]/g, "");
    const safePageSize = VALID_PAGE_SIZES.includes(pageSize)
      ? pageSize
      : DEFAULT_PAGE_SIZE;

    const from = (Math.max(1, currentPage) - 1) * safePageSize;
    const to = from + safePageSize - 1;

    let query = supabase
      .from("service")
      .select(
        `id, service_name, service_code, description, duration, price, buffer_before_minute, buffer_after_minute, is_active, created_at, service_mode ( id, service_id, service_method, is_active )`,
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (sanitizedSearch) {
      query = query.or(
        `service_name.ilike.%${sanitizedSearch}%,service_code.ilike.%${sanitizedSearch}%`,
      );
    }

    const { data: services, count, error } = await query;

    if (error) {
      console.error("Failed to query services:", error);
      return { services: [], count: 0, error: error.message };
    }

    return {
      services: (services ?? []) as unknown as ServiceItem[],
      count: count ?? 0,
      error: null,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load services.";
    console.error("Error in getServicesList:", err);
    return { services: [], count: 0, error: message };
  }
}
