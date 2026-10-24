import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppointmentBookingForm } from "./_components/booking-form";
import { AvailableService } from "@/type/appointment";

export default async function NewAppointmentPage() {
  const { user } = await requireRole(["CLIENT"]);
  const supabase = await createClient();

  const { data: clientProfile } = await supabase
    .from("user_profile")
    .select("id")
    .eq("user_id", user.id)
    .single();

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
    <main className="px-6 w-full max-w-4xl mx-auto min-h-[90vh] py-6 flex flex-col">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Book an Appointment</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Select a service, practitioner, and your preferred schedule.
        </p>
      </div>

      <div className="bg-card border rounded-xl p-6 shadow-sm">
        <AppointmentBookingForm
          clientId={clientProfile?.id ?? ""}
          services={services}
        />
      </div>
    </main>
  );
}
