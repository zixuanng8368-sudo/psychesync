import { createClient } from "@/utils/supabase/server";
import ServiceTable from "./_components/service-table";
import NewServiceButton from "./_components/new-service";

const PAGE_SIZE = 10;

interface ServicePageProps {
  searchParams: Promise<{
    page?: string;
  }>;
}

export default async function ServicePage({
  searchParams,
}: Readonly<ServicePageProps>) {
  const { page } = await searchParams;

  const supabase = await createClient();

  const requestedPage = Math.max(Number(page ?? "1"), 1);

  // Get total records first
  const { count, error: countError } = await supabase
    .from("service")
    .select("*", { count: "exact", head: true });

  if (countError) {
    throw new Error(countError.message);
  }

  const totalPages = Math.max(
    1,
    Math.ceil((count ?? 0) / PAGE_SIZE)
  );

  // Prevent going beyond the last page
  const currentPage = Math.min(requestedPage, totalPages);

  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data: services, error } = await supabase
    .from("service")
    .select("*")
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error(error.message);
  }

  return (
    <div className="container mx-auto space-y-6 p-2">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">
            Service Management
          </h1>

          <p className="text-muted-foreground">
            Create, edit and manage counselling services.
          </p>

          <p className="mt-1 text-sm text-muted-foreground">
            {count} service{count === 1 ? "" : "s"} found
          </p>
        </div>

        <NewServiceButton />      
      </div>

      <ServiceTable
        services={services ?? []}
        currentPage={currentPage}
        totalPages={totalPages}
      />
    </div>
  );
}