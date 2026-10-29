import {
  DollarSign,
  Users,
  CalendarCheck,
  Star,
  Clock,
  TrendingUp,
} from "lucide-react";
import { ComprehensiveReportData } from "@/type/reports";

interface ReportKpiCardsProps {
  data: ComprehensiveReportData;
}

export function ReportKpiCards({ data }: Readonly<ReportKpiCardsProps>) {
  const { financial, clients, appointments, cases } = data;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Revenue Collected */}
      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5 shadow-xs flex flex-col justify-between space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <DollarSign className="h-4 w-4" />
            <span>Revenue Collected</span>
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-800 dark:text-emerald-300">
            {financial.settlementRate}% Settled
          </span>
        </span>
        <div>
          <div className="text-2xl lg:text-3xl font-extrabold text-foreground font-mono tracking-tight">
            MYR {financial.totalRevenueCollected.toFixed(2)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
            <Clock className="h-3 w-3 text-amber-600" />
            <span>MYR {financial.totalPendingReceivables.toFixed(2)} pending</span>
          </p>
        </div>
      </div>

      {/* 2. Client Roster */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Users className="h-4 w-4 text-primary" />
            <span>Clients Portfolio</span>
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary">
            {clients.activeClients} Active
          </span>
        </span>
        <div>
          <div className="text-2xl lg:text-3xl font-extrabold text-foreground font-mono tracking-tight">
            {clients.totalClients}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
            <TrendingUp className="h-3 w-3 text-emerald-600" />
            <span>{clients.newClientsCount} joined in selected period</span>
          </p>
        </div>
      </div>

      {/* 3. Session Volume & Completion */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <CalendarCheck className="h-4 w-4 text-blue-600" />
            <span>Consultations</span>
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-700 dark:text-blue-400">
            {appointments.completionRate}% Done
          </span>
        </span>
        <div>
          <div className="text-2xl lg:text-3xl font-extrabold text-foreground font-mono tracking-tight">
            {appointments.totalAppointments}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {appointments.completedAppointments} completed &bull; {appointments.confirmedAppointments} upcoming
          </p>
        </div>
      </div>

      {/* 4. Patient Feedback Rating */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Star className="h-4 w-4 text-amber-500" />
            <span>Client Satisfaction</span>
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
            {appointments.totalFeedbackCount} reviews
          </span>
        </span>
        <div>
          <div className="text-2xl lg:text-3xl font-extrabold text-foreground font-mono tracking-tight flex items-baseline gap-1">
            {appointments.averageRating !== null ? (
              <>
                <span>{appointments.averageRating}</span>
                <span className="text-xs font-normal text-muted-foreground">/ 5.0</span>
              </>
            ) : (
              <span className="text-lg font-normal text-muted-foreground">No ratings</span>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {cases.openCases} ongoing therapy cases active
          </p>
        </div>
      </div>
    </div>
  );
}
