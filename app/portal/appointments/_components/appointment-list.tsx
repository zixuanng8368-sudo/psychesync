import { createClient } from "@/lib/supabase/server";
import { AppointmentCard } from "./appointment-card";
import { EmptyAppointmentState } from "./empty-appointment-state";
import { AppointmentItem } from "@/type/appointment";

async function getUserAppointments(
  clientId: string,
): Promise<AppointmentItem[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("appointment")
    .select(
      `
      id,
      appointment_date,
      start_time,
      end_time,
      google_meet_url,
      appointment_status,
      billing_status,
      client:user_profile!appointment_client_id_fkey (
        id,
        first_name,
        middle_name,
        last_name,
        image,
        email
      ),
      practitioner:user_profile!appointment_practitioner_id_fkey (
        id,
        first_name,
        middle_name,
        last_name,
        image,
        email
      ),
      service:service!appointment_service_id_fkey (
        id,
        service_name,
        duration,
        price
      ),
      service_mode:service_mode!appointment_service_mode_id_fkey (
        id,
        service_method
      )
    `,
    )
    .eq("client_id", clientId)
    .order("appointment_date", { ascending: false });

  if (error || !data) {
    console.error("Error fetching appointments:", error);
    return [];
  }

  return data as unknown as AppointmentItem[];
}

export async function AppointmentList({
  userId,
}: Readonly<{ userId: string }>) {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("user_profile")
    .select("id")
    .eq("user_id", userId)
    .single();

  const appointments = profile?.id
    ? await getUserAppointments(profile.id)
    : [];

  if (appointments.length === 0) {
    return <EmptyAppointmentState />;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
      {appointments.map((appointment) => (
        <AppointmentCard key={appointment.id} appointment={appointment} />
      ))}
    </div>
  );
}