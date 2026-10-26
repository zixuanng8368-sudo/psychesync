import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EditAppointmentForm } from "./_components/edit-form";
import { AvailableService } from "@/type/appointment";

export default async function EditAppointmentPage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;
  const { userProfileId } = await requireRole(["CLIENT"]);
  const supabase = await createClient();

  // 1. Fetch current appointment verifying client profile ownership
  const { data: appointment, error } = await supabase
    .from("appointment")
    .select(`
      id,
      service_id,
      practitioner_id,
      service_mode_id,
      appointment_date,
      start_time,
      appointment_status
    `)
    .eq("id", id)
    .eq("client_id", userProfileId)
    .single();

  if (error || !appointment) {
    notFound();
  }

  // Prevent editing already completed or cancelled appointments
  if (appointment.appointment_status !== "CONFIRMED") {
    redirect("/portal/appointments");
  }

  // Future check: only future appointments can be rescheduled
  const sessionDateTime = new Date(
    `${appointment.appointment_date}T${appointment.start_time.slice(0, 5)}:00`,
  );
  if (sessionDateTime < new Date()) {
    redirect("/portal/appointments");
  }

  // 2. Fetch available services
  const { data: servicesData } = await supabase
    .from("service")
    .select(`
      id,
      service_name,
      duration,
      buffer_before_minute,
      buffer_after_minute,
      price,
      service_modes:service_mode (
        id,
        service_method,
        is_active
      )
    `)
    .eq("is_active", true);

  const services = (servicesData ?? []) as unknown as AvailableService[];

  return (
    <main className="w-full flex flex-col p-6 space-y-6">
      <Link
        href="/portal/appointments"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Your Appointments
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">
          Reschedule Consultation
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Select a new time slot or practitioner for your therapy session.
        </p>
      </div>

      <div className="bg-card border rounded-xl p-6 shadow-sm">
        <EditAppointmentForm
          appointmentId={appointment.id}
          services={services}
          defaultValues={{
            serviceId: appointment.service_id,
            practitionerId: appointment.practitioner_id,
            serviceModeId: appointment.service_mode_id,
            appointmentDate: appointment.appointment_date,
            startTime: appointment.start_time.slice(0, 5),
          }}
        />
      </div>
    </main>
  );
}
