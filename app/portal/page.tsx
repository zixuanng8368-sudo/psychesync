import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { BookOpen, Calendar, Settings2, User } from "lucide-react";

export default async function PortalPage() {
  const { user } = await requireRole(["CLIENT"]);

  const quickLinks = [
    {
      title: "Appointments",
      description: "View upcoming sessions or book a new counselling appointment.",
      href: "/portal/appointments",
      icon: Calendar,
    },
    {
      title: "Resource Library",
      description: "Explore psychoeducational articles, self-help guides, and worksheets.",
      href: "/portal/resources",
      icon: BookOpen,
    },
    {
      title: "Your Profile",
      description: "Update your personal details and contact information.",
      href: "/portal/profile",
      icon: User,
    },
    {
      title: "Security & Settings",
      description: "Manage your password and configure two-factor authentication (2FA).",
      href: "/portal/settings",
      icon: Settings2,
    },
  ];

  return (
    <main className="w-full flex flex-col p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Client Portal</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Welcome to PsycheSync, {user.email}. Access your mental health resources and appointments below.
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
                View &rarr;
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
