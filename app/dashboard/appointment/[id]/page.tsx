import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getPractitionerAppointmentById } from "@/data-access/appointment";
import { getAppointmentClinicalNote } from "@/data-access/clinical-notes";
import { getCaseById, getClientCases } from "@/data-access/case";
import { AppointmentDetailView } from "@/components/appointments/appointment-detail-view";

export default async function AppointmentDetailPage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;
  const { userProfileId } = await requireRole(["PRACTITIONER", "ADMIN"]);

  const { data: appointment, error } = await getPractitionerAppointmentById(id);

  if (error || !appointment) {
    notFound();
  }

  const [noteRes, linkedCaseRes, clientCasesRes] = await Promise.all([
    getAppointmentClinicalNote(id),
    appointment.case_id
      ? getCaseById(appointment.case_id)
      : Promise.resolve({ data: null, error: null }),
    appointment.client?.id
      ? getClientCases(appointment.client.id)
      : Promise.resolve({ data: [], error: null }),
  ]);

  return (
    <main className="w-full flex flex-col p-6">
      <AppointmentDetailView
        appointment={appointment}
        practitionerId={userProfileId}
        initialNote={noteRes.data}
        linkedCase={linkedCaseRes.data}
        clientCases={clientCasesRes.data ?? []}
      />
    </main>
  );
}
