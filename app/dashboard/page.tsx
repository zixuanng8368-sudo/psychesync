import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getPractitionerDashboardData } from "@/data-access/dashboard";
import { PractitionerKpis } from "./_components/practitioner-kpis";
import { TodayAgenda } from "./_components/today-agenda";
import { ActionRequiredTray } from "./_components/action-required-tray";
import {
  PractitionerKpiSkeleton,
  TodayAgendaSkeleton,
  ActionRequiredSkeleton,
} from "./_components/dashboard-skeletons";
import {
  BookOpen,
  Calendar,
  Users,
  Settings2,
  Receipt,
  ArrowRight,
} from "lucide-react";

const quickLinks = [
  {
    title: "Client Dossiers",
    description: "Manage client longitudinal records, active cases, and assessments.",
    href: "/dashboard/client",
    icon: Users,
  },
  {
    title: "Appointments Calendar",
    description: "Inspect clinical schedule, manage booking slots, and join calls.",
    href: "/dashboard/appointment",
    icon: Calendar,
  },
  {
    title: "Billing & Invoices",
    description: "Generate multi-appointment invoices and track client payment statuses.",
    href: "/dashboard/invoices",
    icon: Receipt,
  },
  {
    title: "Resource Library",
    description: "Publish psychoeducational articles, self-help worksheets, and guides.",
    href: "/dashboard/resources",
    icon: BookOpen,
  },
  {
    title: "Settings & Availability",
    description: "Manage your clinical working hours, profile details, and security.",
    href: "/dashboard/settings",
    icon: Settings2,
  },
];

export default async function DashboardPage() {
  const { user } = await requireRole(["PRACTITIONER"]);

  return (
    <main className="w-full flex flex-col p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Practitioner Workspace</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Welcome back, {user.email}. Here is your clinical daily overview and schedule.
          </p>
        </div>
      </div>

      {/* Streamed Dashboard Content */}
      <Suspense fallback={<PractitionerDashboardFallback />}>
        <PractitionerDashboardContent />
      </Suspense>

      {/* Quick Clinical Tool Navigation */}
      <div className="pt-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Clinical Tools & Navigation
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.title}
                href={link.href}
                className="group flex flex-col justify-between rounded-xl border bg-card p-4 shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
              >
                <div>
                  <div className="mb-3 inline-flex rounded-lg bg-primary/10 p-2.5 text-primary group-hover:bg-primary/20 transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-semibold">{link.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                    {link.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-1 text-xs font-medium text-primary">
                  <span>Open</span>
                  <ArrowRight className="h-3 w-3" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}

async function PractitionerDashboardContent() {
  const { data, error } = await getPractitionerDashboardData();

  if (error || !data) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
        Unable to load dashboard data. Please refresh or contact support if the problem persists.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 4-Card Caseload & Daily KPIs */}
      <PractitionerKpis metrics={data.metrics} />

      {/* Today's Clinical Agenda */}
      <TodayAgenda appointments={data.todayAppointments} />

      {/* Action Required Triage Tray */}
      <ActionRequiredTray
        unlockedNotes={data.actionItems.unlockedNotes}
        unreviewedAssessments={data.actionItems.unreviewedAssessments}
        unbilledSessions={data.actionItems.unbilledSessions}
      />
    </div>
  );
}

function PractitionerDashboardFallback() {
  return (
    <div className="space-y-6">
      <PractitionerKpiSkeleton />
      <TodayAgendaSkeleton />
      <ActionRequiredSkeleton />
    </div>
  );
}
