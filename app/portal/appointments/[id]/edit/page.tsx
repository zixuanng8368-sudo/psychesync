import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { EditAppointmentForm } from "./_components/edit-form";


export type AvailableService = {
  id: string;
  service_name: string;
  duration: number;
  buffer_before_minute: number;
  buffer_after_minute: number;
  price: number;
  service_modes: {
    id: string;
    service_method: "PHYSICAL" | "ONLINE" | "HYBRID";
    is_active: boolean;
  }[];
};

export default async function EditAppointmentPage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const { id } = await params;
  const { user } = await requireRole(["CLIENT"]);
  const supabase = await createClient();

  // 1. Fetch current appointment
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
    .eq("client_id", user.id)
    .single();

  if (error || !appointment) {
    notFound();
  }

  // Prevent editing already completed or cancelled appointments
  if (appointment.appointment_status !== "CONFIRMED") {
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
    <main className="max-w-2xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">
          Reschedule Appointment
        </h1>
        <p className="text-sm text-muted-foreground">
          Update the service, practitioner, or scheduled time slot.
        </p>
      </div>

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
    </main>
  );
}