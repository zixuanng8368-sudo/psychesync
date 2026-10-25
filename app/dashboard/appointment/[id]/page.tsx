import { requireRole } from "@/lib/auth";
import { notFound } from "next/navigation";
import { getPractitionerAppointmentById } from "@/data-access/appointment";
import { getAppointmentClinicalNote } from "@/data-access/clinical-notes";
import { getCaseById, getClientCases } from "@/data-access/case";
import { AppointmentDetailView } from "@/components/appointments/appointment-detail-view";

interface AppointmentDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AppointmentDetailPage({
  params,
}: Readonly<AppointmentDetailPageProps>) {
  const { userProfileId } = await requireRole(["PRACTITIONER", "ADMIN"]);
  const { id } = await params;

  const { data: appointment, error } =
    await getPractitionerAppointmentById(id);

  if (error || !appointment) {
    notFound();
  }

  const clientId = appointment.client?.id;

  const [noteRes, clientCasesRes, linkedCaseRes] = await Promise.all([
    getAppointmentClinicalNote(id),
    clientId ? getClientCases(clientId) : Promise.resolve({ data: [] }),
    appointment.case_id
      ? getCaseById(appointment.case_id)
      : Promise.resolve({ data: null }),
  ]);

  return (
    <main className="mx-auto flex min-h-[70vh] w-full flex-col px-6 py-2">
      <AppointmentDetailView
        appointment={appointment}
        practitionerId={userProfileId}
        initialNote={noteRes.data}
        linkedCase={linkedCaseRes.data}
        clientCases={clientCasesRes.data || []}
      />
    </main>
  );
}
