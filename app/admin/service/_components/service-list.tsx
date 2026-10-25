import { createClient } from "@/lib/supabase/server";
import SearchService from "./search-service";
import NewServiceButton from "./new-service";
import { requireRole } from "@/lib/auth";
import ServiceItem from "./service-item";
import Pagination from "@/components/pagination";
import { Layers, Search } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const VALID_PAGE_SIZES = [10, 20, 50, 100];
const DEFAULT_PAGE_SIZE = 10;

interface ServiceListProps {
  currentPage: number;
  pageSize?: number;
  search: string;
}

export default async function ServiceList({
  currentPage,
  pageSize = DEFAULT_PAGE_SIZE,
  search,
}: Readonly<ServiceListProps>) {
  await requireRole(["ADMIN"]);

  const supabase = await createClient();
  const sanitizedSearch = search.trim().replace(/[,()]/g, "");

  const safePageSize = VALID_PAGE_SIZES.includes(pageSize)
    ? pageSize
    : DEFAULT_PAGE_SIZE;

  const from = (currentPage - 1) * safePageSize;
  const to = from + safePageSize - 1;

  // Single query for both paginated data and exact total count
  let servicesQuery = supabase
    .from("service")
    .select(
      `id, service_name, service_code, description, duration, price, buffer_before_minute, buffer_after_minute, is_active, created_at, service_mode ( id, service_method, is_active )`,
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (sanitizedSearch) {
    servicesQuery = servicesQuery.or(
      `service_name.ilike.%${sanitizedSearch}%,service_code.ilike.%${sanitizedSearch}%`,
    );
  }

  const { data: services, count, error } = await servicesQuery;

  if (error) {
    throw new Error(`Failed to fetch services: ${error.message}`);
  }

  const isEmpty = !services || services.length === 0;

  return (
    <div className="space-y-6">
      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <SearchService />
        {!isEmpty && <NewServiceButton />}
      </div>

      {/* Empty State: No Services in Database */}
      {isEmpty && !sanitizedSearch && (
        <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
            <Layers className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-semibold">No services available</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground mb-6">
            Create your first counselling service so clients can begin browsing and
            booking appointments.
          </p>
          <NewServiceButton />
        </div>
      )}

      {/* Empty State: No Matches for Search Query */}
      {isEmpty && sanitizedSearch && (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground mb-4">
            <Search className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-semibold">No services found</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground mb-6">
            No services match{" "}
            <span className="font-semibold text-foreground">
              &quot;{search.trim()}&quot;
            </span>
            . Try checking for typos or searching a different term.
          </p>
          <Button variant="outline" asChild size="sm">
            <Link href="/admin/service">Clear Search</Link>
          </Button>
        </div>
      )}

      {/* Service List Grid */}
      {!isEmpty && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((service) => (
              <ServiceItem key={service.id} service={service} />
            ))}
          </div>

          {/* Consistent Project-Wide Pagination */}
          <Pagination count={count ?? 0} />
        </>
      )}
    </div>
  );
}
