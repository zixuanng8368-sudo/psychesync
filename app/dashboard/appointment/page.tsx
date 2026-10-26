import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getPractitionerAppointments } from "@/data-access/appointment";
import { AppointmentCalendar } from "@/components/appointments/appointment-calendar";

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
        <Suspense fallback={<CalendarSkeleton />}>
          <AppointmentCalendar initialAppointments={appointments ?? []} />
        </Suspense>
      )}
    </main>
  );
}

function CalendarSkeleton() {
  return (
    <div className="w-full space-y-4 animate-pulse">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 h-48 bg-muted/30 rounded-xl" />
      <div className="h-14 bg-muted/40 rounded-xl" />
      <div className="h-[500px] bg-muted/20 rounded-xl" />
    </div>
  );
}
