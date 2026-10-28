import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getClientDossierById } from "@/data-access/client";
import { getCaseClinicalNotes } from "@/data-access/clinical-notes";
import {
  getAssessmentAssignments,
  getAssessmentTemplates,
  getClientAssessmentTrendData,
} from "@/data-access/assessment";
import { requireRole } from "@/lib/auth";
import { formatFullName } from "@/util/formatter";
import { ClinicalNoteItem } from "@/type/clinical-notes";
import ClientDossierHeader from "./_components/client-dossier-header";
import ClientDossierTabs from "./_components/client-dossier-tabs";

export default async function ClientDetailPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  const { userProfileId } = await requireRole(["PRACTITIONER", "ADMIN"]);

  const { data: client, error } = await getClientDossierById(id);

  if (error || !client) {
    notFound();
  }

  const { cases, appointments, client_profile, invoices, financialSummary } =
    client;
  const activeCase = cases.find((c) => c.case_status === "OPEN");

  // Fetch clinical notes, templates, assignments, and trend data in parallel
  const [notesResults, templatesRes, assignmentsRes, trendDataRes] =
    await Promise.all([
      Promise.all(
        cases.map(async (c) => {
          const res = await getCaseClinicalNotes(c.id);
          return { caseId: c.id, notes: res.data || [] };
        })
      ),
      getAssessmentTemplates(),
      getAssessmentAssignments({ clientId: client.id }),
      getClientAssessmentTrendData(client.id),
    ]);

  const notesByCaseId: Record<string, ClinicalNoteItem[]> = {};
  for (const item of notesResults) {
    notesByCaseId[item.caseId] = item.notes;
  }

  const templates = templatesRes.data || [];
  const assessmentAssignments = assignmentsRes.data || [];
  const trendData = trendDataRes.data || [];

  const clientName = formatFullName(
    client.first_name,
    client.middle_name,
    client.last_name,
  );

  const primaryPractitionerName =
    activeCase?.practitioner
      ? `${activeCase.practitioner.first_name} ${activeCase.practitioner.last_name}`
      : null;

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      {/* Back navigation */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="gap-1.5 -ml-2 text-xs"
        >
          <Link href="/dashboard/client">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Clients</span>
          </Link>
        </Button>
      </div>

      {/* Client Header Card */}
      <ClientDossierHeader
        clientId={client.id}
        clientName={clientName}
        email={client.email}
        phoneNumber={client.phone_number}
        image={client.image}
        createdAt={client.created_at}
        hasActiveCase={Boolean(activeCase)}
        practitionerProfileId={userProfileId}
        cases={cases}
      />

      {/* 5-Tab Carepatron-Style Dossier View */}
      <ClientDossierTabs
        clientId={client.id}
        clientName={clientName}
        firstName={client.first_name}
        middleName={client.middle_name}
        lastName={client.last_name}
        email={client.email}
        phoneNumber={client.phone_number}
        createdAt={client.created_at}
        profile={client_profile}
        cases={cases}
        appointments={appointments}
        invoices={invoices}
        financialSummary={financialSummary}
        notesByCaseId={notesByCaseId}
        assignedPractitionerName={primaryPractitionerName}
        templates={templates}
        assessmentAssignments={assessmentAssignments}
        trendData={trendData}
      />
    </main>
  );
}
