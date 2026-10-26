import { requireRole } from "@/lib/auth";
import { Suspense } from "react";
import AdminClientTable from "./_components/admin-client-table";
import AdminClientSkeleton from "./_components/admin-client-skeleton";

interface AdminClientPageProps {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    search?: string;
    caseStatus?: string;
    gender?: string;
    emergencyStatus?: string;
  }>;
}

export default async function AdminClientPage({
  searchParams,
}: Readonly<AdminClientPageProps>) {
  await requireRole(["ADMIN"]);

  const { page, pageSize, search, caseStatus, gender, emergencyStatus } =
    await searchParams;

  const currentPage = Math.max(1, Number(page) || 1);
  const currentPageSize = Math.max(1, Number(pageSize) || 10);
  const currentSearch = search || "";
  const currentCaseStatus = caseStatus || "ALL";
  const currentGender = gender || "ALL";
  const currentEmergencyStatus = emergencyStatus || "ALL";

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Patient Directory & Governance
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Clinic-wide client records, emergency contact safety compliance, case assignments, and appointment auditing.
        </p>
      </div>

      <Suspense
        key={`${currentPage}-${currentPageSize}-${currentSearch}-${currentCaseStatus}-${currentGender}-${currentEmergencyStatus}`}
        fallback={<AdminClientSkeleton />}
      >
        <AdminClientTable
          currentPage={currentPage}
          pageSize={currentPageSize}
          search={currentSearch}
          caseStatus={currentCaseStatus}
          gender={currentGender}
          emergencyStatus={currentEmergencyStatus}
        />
      </Suspense>
    </main>
  );
}
