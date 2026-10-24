import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { AppointmentList } from "./_components/appointment-list";
import { AppointmentsSkeleton } from "./_components/appointment-skeleton";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default async function AppointmentPage() {
  const { user } = await requireRole(["CLIENT"]);

  return (
    <main className="px-6 w-full mx-auto min-h-[90vh] flex flex-col">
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
