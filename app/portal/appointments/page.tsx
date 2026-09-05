import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { AppointmentList } from "./_components/appointment-list";
import { AppointmentsSkeleton } from "./_components/appointment-skeleton";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export type AppointmentItem = {
  id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  google_meet_url: string | null;
  appointment_status:
    | "CONFIRMED"
    | "CANCEL"
    | "NO SHOW"
    | "COMPLETED"
    | "REJECTED";
  billing_status: "BILLED" | "UNBILLED";
  client: {
    id: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    image: string | null;
    email: string | null;
  } | null;
  practitioner: {
    id: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    image: string | null;
    email: string | null;
  } | null;
  service: {
    id: string;
    service_name: string;
    duration: number;
    price: number;
  } | null;
  service_mode: {
    id: string;
    service_method: "PHYSICAL" | "ONLINE" | "HYBRID";
  } | null;
};

export default async function AppointmentPage() {
  const { user } = await requireRole(["CLIENT"]);

  return (
    <main className="px-6 w-full mx-auto min-h-[70vh] flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Your Appointments</h1>
        <Link
          href="appointments/new"
          className={`${buttonVariants({variant: "default"})}`}
        >
          Book New
          <Plus />
        </Link>
      </div>

      <Suspense fallback={<AppointmentsSkeleton />}>
        <AppointmentList userId={user.id} />
      </Suspense>
    </main>
  );
}