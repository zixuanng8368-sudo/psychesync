import { AdminDashboardMetrics, AdminDashboardRange } from "@/type/dashboard";
import { formatPrice } from "@/util/formatter";
import { DollarSign, Receipt, Users, CheckCircle2 } from "lucide-react";

interface AdminMetricsGridProps {
  metrics: AdminDashboardMetrics;
  range: AdminDashboardRange;
}

export function AdminMetricsGrid({ metrics, range }: AdminMetricsGridProps) {
  const rangeLabels: Record<AdminDashboardRange, string> = {
    month: "this month",
    "30d": "past 30 days",
    ytd: "year-to-date",
  };

  const currentRangeLabel = rangeLabels[range];

  const cards = [
    {
      title: "Gross Revenue Collected",
      value: formatPrice(metrics.totalRevenueCollected),
      subtitle: `Paid collections ${currentRangeLabel}`,
      icon: DollarSign,
      color: "text-emerald-600 dark:text-emerald-400",
      bgColor: "bg-emerald-500/10",
    },
    {
      title: "Outstanding Receivables",
      value: formatPrice(metrics.totalPendingReceivables),
      subtitle: "Issued invoices awaiting payment",
      icon: Receipt,
      color: "text-amber-600 dark:text-amber-400",
      bgColor: "bg-amber-500/10",
    },
    {
      title: "Clinical Staff & Patients",
      value: `${metrics.activePractitionersCount} Clinicians`,
      subtitle: `${metrics.totalClientsCount} registered client records`,
      icon: Users,
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-500/10",
    },
    {
      title: "Session Completion Rate",
      value: `${metrics.completionRate}%`,
      subtitle: `${metrics.completedAppointmentsCount} of ${metrics.totalAppointments} appointments held`,
      icon: CheckCircle2,
      color: "text-teal-600 dark:text-teal-400",
      bgColor: "bg-teal-500/10",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="flex flex-col justify-between rounded-xl border bg-card p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {card.title}
              </span>
              <div className={`rounded-lg p-2.5 ${card.bgColor} ${card.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-4">
              <div className="text-2xl font-bold tracking-tight">{card.value}</div>
              <p className="mt-1 text-xs text-muted-foreground">{card.subtitle}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
