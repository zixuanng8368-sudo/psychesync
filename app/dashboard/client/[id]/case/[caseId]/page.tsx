import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getCaseAppointments,
  getCaseById,
  getCaseProgressStats,
  getClientCases,
} from "@/data-access/case";
import { getCaseClinicalNotes } from "@/data-access/clinical-notes";
import { requireRole } from "@/lib/auth";
import { CaseWorkspaceTabs } from "@/components/cases/case-workspace-tabs";
import { CaseSwitcher } from "@/components/cases/case-switcher";
import { formatFullName } from "@/util/formatter";

export default async function CaseWorkspacePage({
  params,
}: Readonly<{
  params: Promise<{ id: string; caseId: string }>;
}>) {
  const { id: clientId, caseId } = await params;
  await requireRole(["PRACTITIONER", "ADMIN"]);

  const [caseRes, clientCasesRes, apptsRes, statsRes, notesRes] =
    await Promise.all([
      getCaseById(caseId),
      getClientCases(clientId),
      getCaseAppointments(caseId),
      getCaseProgressStats(caseId),
      getCaseClinicalNotes(caseId),
    ]);

  const caseItem = caseRes.data;
  if (!caseItem || caseItem.client_id !== clientId) {
    notFound();
  }

  const clientCases = clientCasesRes.data || [];
  const appointments = apptsRes.data || [];
  const stats = statsRes.data || {
    totalSessions: appointments.length,
    completedSessions: 0,
    cancelledSessions: 0,
    noShowSessions: 0,
    upcomingSessions: 0,
    attendanceRate: 0,
    weeksActive: 1,
    milestoneStage: caseItem.case_status === "CLOSED" ? "DISCHARGE" : "INTAKE",
  };
  const notes = notesRes.data || [];

  const clientName = formatFullName(
    caseItem.client?.first_name,
    caseItem.client?.middle_name,
    caseItem.client?.last_name,
  );

  return (
    <main className="w-full max-w-7xl mx-auto px-6 py-4 flex flex-col space-y-6">
      {/* Top Navigation & Case Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="gap-1.5 -ml-2 text-xs w-fit"
        >
          <Link href={`/dashboard/client/${clientId}`}>
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Client Dossier ({clientName})</span>
          </Link>
        </Button>

        <CaseSwitcher
          clientId={clientId}
          clientName={clientName}
          currentCaseId={caseId}
          cases={clientCases}
        />
      </div>

      {/* Main 5-Pillar Case Workspace */}
      <CaseWorkspaceTabs
        caseItem={caseItem}
        stats={stats}
        appointments={appointments}
        notes={notes}
      />
    </main>
  );
}
