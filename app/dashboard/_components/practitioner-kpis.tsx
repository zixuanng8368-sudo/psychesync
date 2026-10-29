import Link from "next/link";
import { Users, Calendar, FileText, ClipboardCheck, ArrowUpRight } from "lucide-react";
import { PractitionerDashboardMetrics } from "@/type/dashboard";

interface PractitionerKpisProps {
  metrics: PractitionerDashboardMetrics;
}

export function PractitionerKpis({ metrics }: PractitionerKpisProps) {
  const cards = [
    {
      title: "Active Cases",
      value: metrics.activeCasesCount,
      subtitle: "Ongoing client episodes",
      icon: Users,
      href: "/dashboard/client",
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-500/10",
      alert: false,
    },
    {
      title: "Today's Consultations",
      value: metrics.todayAppointmentsCount,
      subtitle: "Scheduled sessions today",
      icon: Calendar,
      href: "/dashboard/appointment",
      color: "text-teal-600 dark:text-teal-400",
      bgColor: "bg-teal-500/10",
      alert: false,
    },
    {
      title: "Pending SOAP Notes",
      value: metrics.pendingNotesCount,
      subtitle: "Unlocked from last 14 days",
      icon: FileText,
      href: "#action-tray",
      color: metrics.pendingNotesCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground",
      bgColor: metrics.pendingNotesCount > 0 ? "bg-amber-500/10" : "bg-muted",
      alert: metrics.pendingNotesCount > 0,
    },
    {
      title: "Unreviewed Psychometrics",
      value: metrics.unreviewedAssessmentsCount,
      subtitle: "Completed by clients",
      icon: ClipboardCheck,
      href: "#action-tray",
      color: metrics.unreviewedAssessmentsCount > 0 ? "text-indigo-600 dark:text-indigo-400" : "text-muted-foreground",
      bgColor: metrics.unreviewedAssessmentsCount > 0 ? "bg-indigo-500/10" : "bg-muted",
      alert: metrics.unreviewedAssessmentsCount > 0,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Link
            key={card.title}
            href={card.href}
            className="group relative flex flex-col justify-between rounded-xl border bg-card p-5 shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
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
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold tracking-tight">{card.value}</span>
                {card.alert && (
                  <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    Action needed
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{card.subtitle}</p>
            </div>

            <div className="mt-3 flex items-center gap-1 text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
              <span>View details</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
