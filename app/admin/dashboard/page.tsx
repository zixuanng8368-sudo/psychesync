import { requireRole } from "@/lib/auth";
import { createClient } from "@/utils/supabase/server";
import DashboardCharts from "./_components/dashboard-charts";

export default async function AdminDashboardPage() {
  await requireRole(["ADMIN"]);

  const supabase = await createClient();

  const { count: practitionerCount, error: practitionerError } =
    await supabase
      .from("users")
      .select("*", {
        count: "exact",
        head: true,
      })
      .eq("role", "PRACTITIONER");

  if (practitionerError) {
    throw new Error(
      `Failed to fetch practitioners: ${practitionerError.message}`,
    );
  }

  const { data: services, error: serviceError } = await supabase
    .from("service")
    .select("id, service_name");

  if (serviceError) {
    throw new Error(
      `Failed to fetch services: ${serviceError.message}`,
    );
  }

  const serviceCount = services?.length ?? 0;

  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your system.
        </p>
      </div>

      <DashboardCharts
        practitionerCount={practitionerCount ?? 0}
        serviceCount={serviceCount}
      />
    </main>
  );
}