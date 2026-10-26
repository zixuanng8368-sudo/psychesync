import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { BookOpen, Calendar, Users, Settings2 } from "lucide-react";

export default async function DashboardPage() {
  const { user } = await requireRole(["PRACTITIONER"]);

  const quickLinks = [
    {
      title: "Resource Library",
      description: "Manage, create, and publish psychoeducational articles and worksheets.",
      href: "/dashboard/resources",
      icon: BookOpen,
    },
    {
      title: "Appointments",
      description: "View and manage scheduled counselling sessions.",
      href: "/dashboard/appointment",
      icon: Calendar,
    },
    {
      title: "Clients",
      description: "View your assigned clients and their records.",
      href: "/dashboard/client",
      icon: Users,
    },
    {
      title: "Settings",
      description: "Manage your profile, password, and two-factor authentication.",
      href: "/dashboard/settings",
      icon: Settings2,
    },
  ];

  return (
    <main className="w-full flex flex-col p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Practitioner Dashboard</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Welcome back, {user.email}. Here is your clinical workspace overview.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {quickLinks.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.title}
              href={link.href}
              className="flex flex-col justify-between rounded-xl border bg-card p-6 shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
            >
              <div>
                <div className="mb-4 inline-flex rounded-lg bg-primary/10 p-3 text-primary">
                  <Icon className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-semibold">{link.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {link.description}
                </p>
              </div>
              <div className="mt-4 text-xs font-medium text-primary">
                Open &rarr;
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
