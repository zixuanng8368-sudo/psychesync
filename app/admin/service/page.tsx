import { requireRole } from "@/lib/auth";
import { Suspense } from "react";
import ServiceList from "./_components/service-list";
import ServiceSkeleton from "./_components/service-skeleton";

interface ServicePageProps {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    search?: string;
  }>;
}

export default async function ServicePage({
  searchParams,
}: Readonly<ServicePageProps>) {
  await requireRole(["ADMIN"]);

  const { page, pageSize, search } = await searchParams;

  const currentPage = Math.max(1, Number(page) || 1);
  const currentPageSize = Math.max(1, Number(pageSize) || 10);
  const currentSearch = search || "";

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Service Management
        </h1>

        <p className="text-muted-foreground text-sm mt-0.5">
          Create, edit, and manage counselling services and consultation modes.
        </p>
      </div>

      <Suspense
        key={`${currentPage}-${currentPageSize}-${currentSearch}`}
        fallback={<ServiceSkeleton />}
      >
        <ServiceList
          search={currentSearch}
          currentPage={currentPage}
          pageSize={currentPageSize}
        />
      </Suspense>
    </main>
  );
}
