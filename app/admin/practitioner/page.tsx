import { requireRole } from "@/lib/auth";
import { Suspense } from "react";
import PractitionerTable from "./_components/practitioner-table";

interface PractitionerPageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
  }>;
}

export default async function PractitionerPage({
  searchParams,
}: Readonly<PractitionerPageProps>) {
  await requireRole(["ADMIN"]);
  const { page, search } = await searchParams;
  const currentPage = Math.max(1, Number(page ?? "1"));

  return (
    <div className="container mx-auto space-y-6 p-2">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Practitioner Management</h1>

          <p className="text-muted-foreground">
            Create, edit and manage clinic practitioner.
          </p>
        </div>
      </div>

      <Suspense fallback={"Loading practitioners..."}>
        <PractitionerTable currentPage={currentPage} search={search ?? ""} />
      </Suspense>
    </div>
  );
}
