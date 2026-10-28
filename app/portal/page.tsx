import { requireRole } from "@/lib/auth";
import Link from "next/link";
import {
  BookOpen,
  Calendar,
  ClipboardList,
  Settings2,
  User,
  ArrowRight,
} from "lucide-react";
import { getAssessmentAssignments } from "@/data-access/assessment";
import { Button } from "@/components/ui/button";

export default async function PortalPage() {
  const { user } = await requireRole(["CLIENT"]);

  const { data: assignments } = await getAssessmentAssignments();
  const allAssignments = assignments || [];
  const pending = allAssignments.filter(
    (a) => a.status === "ASSIGNED" || a.status === "IN_PROGRESS"
  );

  const quickLinks = [
    {
      title: "My Assessments",
      description:
        pending.length > 0
          ? `${pending.length} pending questionnaire${pending.length > 1 ? "s" : ""} awaiting your response.`
          : "Complete clinical questionnaires and measures assigned by your clinician.",
      href: "/portal/assessments",
      icon: ClipboardList,
      badge: pending.length > 0 ? `${pending.length} To-Do` : undefined,
    },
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
    <main className="w-full flex flex-col p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Client Portal</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Welcome to PsycheSync, {user.email}. Access your mental health resources and appointments below.
          </p>
        </div>
      </div>

      {/* Prominent Action Banner for Pending Assessments */}
      {pending.length > 0 && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-2.5 rounded-lg bg-primary/10 text-primary shrink-0">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  Action Required: {pending.length} Clinical Questionnaire{pending.length > 1 ? "s" : ""} Assigned
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full bg-primary text-primary-foreground">
                  Pending
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Your practitioner has assigned clinical questionnaire{pending.length > 1 ? "s" : ""} to support your care and track your treatment progress.
              </p>
            </div>
          </div>
          <Button asChild size="sm" className="gap-2 shrink-0">
            <Link href="/portal/assessments">
              <span>Take Assessment</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {quickLinks.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.title}
              href={link.href}
              className="flex flex-col justify-between rounded-xl border bg-card p-6 shadow-sm transition-all hover:border-primary/50 hover:shadow-md relative"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="inline-flex rounded-lg bg-primary/10 p-3 text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                  {link.badge && (
                    <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                      {link.badge}
                    </span>
                  )}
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
