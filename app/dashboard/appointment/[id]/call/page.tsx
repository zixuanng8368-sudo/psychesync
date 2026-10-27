import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getTelehealthSession } from "@/data-access/telehealth";
import { getAppointmentClinicalNote } from "@/data-access/clinical-notes";
import { getCaseById } from "@/data-access/case";
import { TelehealthContainer } from "@/components/telehealth/telehealth-container";

interface PractitionerCallPageProps {
  params: Promise<{ id: string }>;
}

export default async function PractitionerCallPage({
  params,
}: Readonly<PractitionerCallPageProps>) {
  await requireRole(["PRACTITIONER", "ADMIN"]);
  const { id } = await params;

  const { data: session, error } = await getTelehealthSession(id);

  if (error || !session) {
    notFound();
  }

  const [noteRes, linkedCaseRes] = await Promise.all([
    getAppointmentClinicalNote(id),
    session.appointment.case_id
      ? getCaseById(session.appointment.case_id)
      : Promise.resolve({ data: null }),
  ]);

  return (
    <main className="mx-auto flex min-h-[85vh] w-full flex-col px-4 sm:px-6 py-4">
      <TelehealthContainer
        session={session}
        returnUrl={`/dashboard/appointment/${id}`}
        initialNote={noteRes.data}
        linkedCase={linkedCaseRes.data}
      />
    </main>
  );
}
