import { requireRole } from "@/lib/auth";
import { createClient } from "@/utils/supabase/server";
import ServiceList from "./_components/service-list";
import { Suspense } from "react";
import Pagination from "./_components/pagination";

const PAGE_SIZE = 10;

interface ServicePageProp {
  searchParams: Promise<{
    page?: string;
    search?: string;
  }>;
}

async function fetchServicePages(search: string) {
  const supabase = await createClient();

  const trimmedSearch = search.trim();

  let query = supabase
    .from("service")
    .select("*", {
      count: "exact",
      head: true,
    });

  if (trimmedSearch) {
    query = query.or(
      `service_name.ilike.%${trimmedSearch}%,service_code.ilike.%${trimmedSearch}%`,
    );
  }

  const { count, error } = await query;

  if (error) {
    throw new Error(
      `Failed to count services: ${error.message}`,
    );
  }

  return Math.max(
    1,
    Math.ceil((count ?? 0) / PAGE_SIZE),
  );
}

export default async function NewServicePage({
  searchParams,
}: Readonly<ServicePageProp>) {
  await requireRole(["ADMIN"]);

  const { page, search } = await searchParams;

  const currentPage = Number(page) || 1;

  const totalPages = await fetchServicePages(search || "");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Service Management
        </h1>

        <p className="text-muted-foreground">
          Create, edit and manage counselling services.
        </p>
      </div>

      <Suspense fallback={<p>Loading services...</p>}>
        <ServiceList
          search={search || ""}
          currentPage={currentPage}
        />
      </Suspense>

      <Pagination totalPages={totalPages} />
    </div>
  );
}