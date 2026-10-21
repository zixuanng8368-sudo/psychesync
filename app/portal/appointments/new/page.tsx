import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppointmentBookingForm } from "./_components/booking-form";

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
    <main className="max-w-2xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Book an Appointment</h1>
        <p className="text-sm text-muted-foreground">
          Select a service, practitioner, mode, and scheduled slot.
        </p>
      </div>

      <AppointmentBookingForm
        clientId={clientProfile?.id ?? ""}
        services={services}
      />
    </main>
  );
}