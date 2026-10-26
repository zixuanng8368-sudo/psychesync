import SearchService from "./search-service";
import NewServiceButton from "./new-service";
import ServiceItem from "./service-item";
import Pagination from "@/components/pagination";
import { Layers, Search } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getServicesList } from "@/data-access/service";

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
  const { services, count, error } = await getServicesList({
    currentPage,
    pageSize,
    search,
  });

  if (error) {
    throw new Error(`Failed to fetch services: ${error}`);
  }

  const isEmpty = !services || services.length === 0;
  const isFiltered = Boolean(search.trim());

  return (
    <div className="space-y-6">
      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <SearchService />
        {!isEmpty && <NewServiceButton />}
      </div>

      {/* Empty State: No Services in Database */}
      {isEmpty && !isFiltered && (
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
      {isEmpty && isFiltered && (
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
          <Pagination count={count} />
        </>
      )}
    </div>
  );
}
