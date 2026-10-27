import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getTelehealthSession } from "@/data-access/telehealth";
import { TelehealthContainer } from "@/components/telehealth/telehealth-container";

interface ClientCallPageProps {
  params: Promise<{ id: string }>;
}

export default async function ClientCallPage({
  params,
}: Readonly<ClientCallPageProps>) {
  await requireRole(["CLIENT"]);
  const { id } = await params;

  const { data: session, error } = await getTelehealthSession(id);

  if (error || !session) {
    notFound();
  }

  return (
    <main className="mx-auto flex min-h-[85vh] w-full flex-col px-4 sm:px-6 py-4">
      <TelehealthContainer
        session={session}
        returnUrl="/portal/appointments"
      />
    </main>
  );
}
