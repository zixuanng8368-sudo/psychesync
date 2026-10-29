import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getAdminDashboardData } from "@/data-access/dashboard";
import { AdminDashboardRange } from "@/type/dashboard";
import { AdminPeriodSwitcher } from "./_components/admin-period-switcher";
import { AdminMetricsGrid } from "./_components/admin-metrics-grid";
import { AdminCharts } from "./_components/admin-charts";
import { RecentInvoicesWidget } from "./_components/recent-invoices-widget";
import {
  AdminChartsSkeleton,
  AdminInvoicesSkeleton,
  AdminKpiSkeleton,
} from "./_components/admin-skeletons";
import {
  Users,
  Settings,
  Receipt,
  FileSpreadsheet,
  ArrowRight,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

interface AdminDashboardPageProps {
  searchParams: Promise<{ range?: string }>;
}

const adminShortcuts = [
  {
    title: "Clinician Directory",
    description: "Manage clinical staff accounts, credentials, and service authorizations.",
    href: "/admin/practitioner",
    icon: Stethoscope,
  },
  {
    title: "Services & Pricing",
    description: "Configure consultation modes, durations, buffer times, and fee schedules.",
    href: "/admin/service",
    icon: Settings,
  },
  {
    title: "Invoices & Billing Hub",
    description: "Audit clinic-wide invoices, payment settlements, and ToyyibPay records.",
    href: "/admin/invoices",
    icon: Receipt,
  },
  {
    title: "Client Registry",
    description: "Audit client profiles, assigned clinicians, and emergency contact readiness.",
    href: "/admin/client",
    icon: Users,
  },
  {
    title: "System Reports",
    description: "Review clinic attendance metrics, case terminations, and audit logs.",
    href: "/admin/reports",
    icon: FileSpreadsheet,
  },
];

export default async function AdminDashboardPage({
  searchParams,
}: AdminDashboardPageProps) {
  await requireRole(["ADMIN"]);
  const resolvedParams = await searchParams;
  const rawRange = resolvedParams.range;

  const validRange: AdminDashboardRange =
    rawRange === "30d" || rawRange === "ytd" ? rawRange : "month";

  return (
    <main className="w-full flex flex-col p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header & Period Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Admin Executive Dashboard</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
              <ShieldCheck className="h-3 w-3" />
              Clinic Operations
            </span>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Platform administration, clinical capacity, and financial collections overview.
          </p>
        </div>

        <AdminPeriodSwitcher currentRange={validRange} />
      </div>

      {/* Streamed Analytics & Metrics */}
      <Suspense fallback={<AdminDashboardFallback />}>
        <AdminDashboardContent range={validRange} />
      </Suspense>

      {/* Administrative Quick Actions */}
      <div className="pt-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Administrative Command Controls
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {adminShortcuts.map((shortcut) => {
            const Icon = shortcut.icon;
            return (
              <Link
                key={shortcut.title}
                href={shortcut.href}
                className="group flex flex-col justify-between rounded-xl border bg-card p-4 shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
              >
                <div>
                  <div className="mb-3 inline-flex rounded-lg bg-primary/10 p-2.5 text-primary group-hover:bg-primary/20 transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-semibold">{shortcut.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                    {shortcut.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-1 text-xs font-medium text-primary">
                  <span>Manage</span>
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

async function AdminDashboardContent({
  range,
}: {
  range: AdminDashboardRange;
}) {
  const { data, error } = await getAdminDashboardData(range);

  if (error || !data) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
        Unable to load administrative analytics. Please refresh or verify system database connectivity.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 4-Card Executive KPI Grid */}
      <AdminMetricsGrid metrics={data.metrics} range={range} />

      {/* Recharts Analytics Suite */}
      <AdminCharts
        revenueTrend={data.revenueTrend}
        appointmentStatus={data.appointmentStatus}
        practitionerWorkload={data.practitionerWorkload}
      />

      {/* Recent Invoices Ledger */}
      <RecentInvoicesWidget invoices={data.recentInvoices} />
    </div>
  );
}

function AdminDashboardFallback() {
  return (
    <div className="space-y-6">
      <AdminKpiSkeleton />
      <AdminChartsSkeleton />
      <AdminInvoicesSkeleton />
    </div>
  );
}
