import { requireRole } from "@/lib/auth";
import { Suspense } from "react";
import ClientTable from "./_components/client-table";
import ClientSkeleton from "./_components/client-skeleton";
import { NewClientDialog } from "./_components/new-client-dialog";

interface ClientPageProps {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    search?: string;
    caseStatus?: string;
    gender?: string;
    emergencyStatus?: string;
  }>;
}

export default async function ClientPage({
  searchParams,
}: Readonly<ClientPageProps>) {
  const { userProfileId } = await requireRole(["PRACTITIONER"]);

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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Assigned Clients
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage clinical client rosters, track active episodes of care, monitor emergency contacts, and initiate direct messaging.
          </p>
        </div>
        <NewClientDialog />
      </div>

      <Suspense
        key={`${currentPage}-${currentPageSize}-${currentSearch}-${currentCaseStatus}-${currentGender}-${currentEmergencyStatus}`}
        fallback={<ClientSkeleton />}
      >
        <ClientTable
          currentPage={currentPage}
          pageSize={currentPageSize}
          search={currentSearch}
          caseStatus={currentCaseStatus}
          gender={currentGender}
          emergencyStatus={currentEmergencyStatus}
          practitionerProfileId={userProfileId}
        />
      </Suspense>
    </main>
  );
}
