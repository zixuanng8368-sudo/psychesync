import { createClient } from "@/utils/supabase/server";
import SearchService from "./search-service";
import NewServiceButton from "./new-service";
import { requireRole } from "@/lib/auth";
import ServiceItem from "./service-item";

const PAGE_SIZE = 10;

interface ServiceListProps {
  currentPage: number;
  search: string;
}

export default async function ServiceList({
  currentPage,
  search,
}: Readonly<ServiceListProps>) {
  await requireRole(["ADMIN"]);

  const supabase = await createClient();
  const trimmedSearch = search.trim();

  // Calculate the records needed for the current page.
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  // Fetch services.
  let servicesQuery = supabase
    .from("service")
    .select(
      ` id, service_name, service_code, description, duration, price, buffer_before_minute, buffer_after_minute, is_active, created_at, service_mode ( id, service_method, is_active ), practitioner_service ( id, practitioner_id ) `,
    )
    .order("created_at", { ascending: false })
    .range(from, to);


  if (trimmedSearch) {
    servicesQuery = servicesQuery.or(
      `service_name.ilike.%${trimmedSearch}%,service_code.ilike.%${trimmedSearch}%`,
    );
  }

  const { data: services, error } = await servicesQuery;

  if (error) {
    throw new Error(`Failed to fetch services: ${error.message}`);
  }

  const isEmpty = !services || services.length === 0;

  return (
    <div className="space-y-4">
      {/* Search and create */}
      <div className="flex items-center justify-between gap-4">
        <SearchService />
        <NewServiceButton />
      </div>

      {/* No services */}
      {isEmpty && !trimmedSearch && (
        <div className="flex min-h-75 flex-col items-center justify-center text-center">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold">No services available</h2>

            <p className="max-w-md text-muted-foreground">
              Create your first counselling service so clients can begin booking
              appointments.
            </p>
          </div>

          <div className="mt-4">
            <NewServiceButton />
          </div>
        </div>
      )}

      {/* No search results */}
      {isEmpty && trimmedSearch && (
        <div className="py-12 text-center">
          <h2 className="text-xl font-semibold">No services found</h2>

          <p className="mt-2 text-muted-foreground">
            No services match{" "}
            <span className="font-medium text-foreground">{trimmedSearch}</span>
            .
          </p>
        </div>
      )}

      {/* Service list */}
      {!isEmpty && (
        <div className="grid grid-cols-2 gap-3">
          {services.map((service) => (
            <ServiceItem key={service.id} service={service} />
          ))}
        </div>
      )}
    </div>
  );
}
