import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getCaseById,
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

  const [caseRes, clientCasesRes, notesRes] = await Promise.all([
    getCaseById(caseId),
    getClientCases(clientId),
    getCaseClinicalNotes(caseId),
  ]);

  const caseItem = caseRes.data;
  if (!caseItem || caseItem.client_id !== clientId) {
    notFound();
  }

  const clientCases = clientCasesRes.data || [];
  const notes = notesRes.data || [];

  const clientName = formatFullName(
    caseItem.client?.first_name,
    caseItem.client?.middle_name,
    caseItem.client?.last_name,
  );

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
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

      {/* Main Single-Page Case Workspace */}
      <CaseWorkspaceTabs
        caseItem={caseItem}
        notes={notes}
      />
    </main>
  );
}
