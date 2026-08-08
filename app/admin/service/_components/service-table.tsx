import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/utils/supabase/server";
import SearchService from "./search-service";
import NewServiceButton from "./new-service";
import { requireRole } from "@/lib/auth";
import EditServiceDialog from "./edit-service";
import DeleteServiceDialog from "./delete-service";

const PAGE_SIZE = 10;

interface ServiceTableProps {
  currentPage: number;
  search: string;
}

export default async function ServiceTable({
  currentPage,
  search,
}: Readonly<ServiceTableProps>) {
  await requireRole(["ADMIN"]);
  const supabase = await createClient();

  const trimmedSearch = search.trim();

  /*
   * Get the total number of matching services.
   * This is needed to calculate the number of pages.
   */
  let countQuery = supabase.from("service").select("*", {
    count: "exact",
    head: true,
  });

  if (trimmedSearch) {
    countQuery = countQuery.or(
      `service_name.ilike.%${trimmedSearch}%,service_code.ilike.%${trimmedSearch}%`,
    );
  }

  const { count, error: countError } = await countQuery;

  if (countError) {
    throw new Error(`Failed to count services: ${countError.message}`);
  }

  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  const safePage = Math.min(Math.max(currentPage, 1), totalPages);

  const from = (safePage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let servicesQuery = supabase
    .from("service")
    .select("*")
    .order("created_at", {
      ascending: false,
    })
    .range(from, to);

  if (trimmedSearch) {
    servicesQuery = servicesQuery.or(
      `service_name.ilike.%${trimmedSearch}%,service_code.ilike.%${trimmedSearch}%`,
    );
  }

  const { data: services, error: servicesError } = await servicesQuery;

  if (servicesError) {
    throw new Error(`Failed to fetch services: ${servicesError.message}`);
  }

  const isEmpty = !services || services.length === 0;

  /*
   * No services at all.
   */
  if (isEmpty && count === 0 && !trimmedSearch) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between">
          <SearchService />
          <NewServiceButton />
        </div>

        <div className="rounded-lg border h-[70vh] flex justify-center items-center">
          <div className="flex min-h-100 flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="space-y-2">
              <h2 className="text-2xl font-semibold">No services yet</h2>

              <p className="max-w-md text-muted-foreground">
                Create your first counselling service so clients can begin
                booking appointments.
              </p>
            </div>

            <NewServiceButton />
          </div>
        </div>
      </div>
    );
  }

  /*
   * Search returned no results.
   */
  if (isEmpty && trimmedSearch) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between">
        <SearchService />
        <NewServiceButton/>
        </div>

        <div className="rounded-lg border h-[70vh] flex justify-center items-center">
          <div className="flex min-h-100 flex-col items-center justify-center gap-3 px-6 text-center">
            <h2 className="text-2xl font-semibold">No services found</h2>

            <p className="text-muted-foreground">
              No services match{" "}
              <span className="font-medium">{trimmedSearch}</span>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const previousPage = safePage - 1;
  const nextPage = safePage + 1;

  const previousParams = new URLSearchParams();
  previousParams.set("page", String(previousPage));

  if (trimmedSearch) {
    previousParams.set("search", trimmedSearch);
  }

  const nextParams = new URLSearchParams();
  nextParams.set("page", String(nextPage));

  if (trimmedSearch) {
    nextParams.set("search", trimmedSearch);
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <SearchService />
        <NewServiceButton />
      </div>

      <div className="overflow-x-auto rounded-lg border h-[60vh]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Service Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Buffer Before</TableHead>
              <TableHead>Buffer After</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead className="text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {services.map((service) => (
              <TableRow key={service.id}>
                <TableCell className="font-medium">
                  {service.service_code}
                </TableCell>

                <TableCell>{service.service_name}</TableCell>

                <TableCell className="max-w-xs truncate">
                  {service.description || "-"}
                </TableCell>

                <TableCell>{service.duration} mins</TableCell>

                <TableCell>{service.buffer_before_minute} mins</TableCell>

                <TableCell>{service.buffer_after_minute} mins</TableCell>

                <TableCell>RM {Number(service.price).toFixed(2)}</TableCell>

                <TableCell>
                  {new Date(service.created_at).toLocaleDateString()}
                </TableCell>

                <TableCell>
                  <div className="flex justify-center gap-2">
                    <EditServiceDialog service={service} /> 
                    <DeleteServiceDialog serviceId={service.id} serviceName={service.service_name} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <Button asChild variant="outline" disabled={safePage <= 1}>
          <Link
            href={`?${previousParams.toString()}`}
            aria-disabled={safePage <= 1}
            tabIndex={safePage <= 1 ? -1 : undefined}
          >
            Previous
          </Link>
        </Button>

        <span className="text-sm text-muted-foreground">
          Page {safePage} of {totalPages}
        </span>

        <Button asChild variant="outline" disabled={safePage >= totalPages}>
          <Link
            href={`?${nextParams.toString()}`}
            aria-disabled={safePage >= totalPages}
            tabIndex={safePage >= totalPages ? -1 : undefined}
          >
            Next
          </Link>
        </Button>
      </div>
    </div>
  );
}
