import { requireRole } from "@/lib/auth";
import { Suspense } from "react";
import PractitionerTable from "./_components/practitioner-table";
import PractitionerSkeleton from "./_components/practitioner-skeleton";

interface PractitionerPageProps {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    search?: string;
  }>;
}

export default async function PractitionerPage({
  searchParams,
}: Readonly<PractitionerPageProps>) {
  await requireRole(["ADMIN"]);

  const { page, pageSize, search } = await searchParams;

  const currentPage = Math.max(1, Number(page) || 1);
  const currentPageSize = Math.max(1, Number(pageSize) || 10);
  const currentSearch = search || "";

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Practitioner Management
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          Manage clinic mental health practitioners, clinical credentials, authorized services, and availability schedules.
        </p>
      </div>

      <Suspense
        key={`${currentPage}-${currentPageSize}-${currentSearch}`}
        fallback={<PractitionerSkeleton />}
      >
        <PractitionerTable
          currentPage={currentPage}
          pageSize={currentPageSize}
          search={currentSearch}
        />
      </Suspense>
    </main>
  );
}
