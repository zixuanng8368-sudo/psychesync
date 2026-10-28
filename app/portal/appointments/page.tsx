import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getClientAppointments } from "@/data-access/appointment";
import { AppointmentList } from "./_components/appointment-list";
import { AppointmentsSkeleton } from "./_components/appointment-skeleton";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default async function AppointmentPage() {
  await requireRole(["CLIENT"]);

  return (
    <main className="w-full flex flex-col p-6">
      {/* Immediate Static Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your Appointments</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your therapy sessions, consultations, and review feedback.
          </p>
        </div>

        <Link
          href="/portal/appointments/new"
          className={`${buttonVariants({ variant: "default" })} gap-1.5`}
        >
          <Plus className="h-4 w-4" />
          Book New Consultation
        </Link>
      </div>

      {/* Streaming Boundary */}
      <Suspense fallback={<AppointmentsSkeleton />}>
        <AppointmentsContent />
      </Suspense>
    </main>
  );
}

async function AppointmentsContent() {
  const { data: appointments, error } = await getClientAppointments();

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
        Failed to load appointments: {error.message}
      </div>
    );
  }

  return <AppointmentList appointments={appointments ?? []} />;
}
