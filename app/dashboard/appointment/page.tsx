import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getPractitionerAppointments } from "@/data-access/appointment";
import { AppointmentCalendar } from "@/components/appointments/appointment-calendar";
import { AppointmentCalendarSkeleton } from "@/components/appointments/appointment-skeleton";

export default async function AppointmentPage() {
  await requireRole(["PRACTITIONER"]);

  const { data: appointments, error } = await getPractitionerAppointments();

  return (
    <main className="w-full flex flex-col p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Appointments</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            View your clinical schedule, consultations, and appointment analytics.
          </p>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
          Failed to load appointments: {error.message}
        </div>
      ) : (
        <Suspense fallback={<AppointmentCalendarSkeleton />}>
          <AppointmentCalendar initialAppointments={appointments ?? []} />
        </Suspense>
      )}
    </main>
  );
}
