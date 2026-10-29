import {
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Video,
  Building2,
  Sparkles,
  Star,
} from "lucide-react";
import { ReportAppointmentMetrics } from "@/type/reports";

interface ReportAppointmentsTabProps {
  appointments: ReportAppointmentMetrics;
}

export function ReportAppointmentsTab({
  appointments,
}: Readonly<ReportAppointmentsTabProps>) {
  const total = appointments.totalAppointments;

  const physicalPercent =
    total > 0
      ? Math.round((appointments.modeBreakdown.physical / total) * 100)
      : 0;

  const onlinePercent =
    total > 0
      ? Math.round((appointments.modeBreakdown.online / total) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* 4 Status Breakdown Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Completed */}
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              <span>Completed</span>
            </span>
            <span>{appointments.completionRate}%</span>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {appointments.completedAppointments}
          </div>
          <p className="text-[11px] text-muted-foreground">Successfully concluded sessions</p>
        </div>

        {/* Confirmed / Upcoming */}
        <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-blue-800 dark:text-blue-400">
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              <span>Upcoming</span>
            </span>
            <span>
              {total > 0
                ? Math.round((appointments.confirmedAppointments / total) * 100)
                : 0}
              %
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {appointments.confirmedAppointments}
          </div>
          <p className="text-[11px] text-muted-foreground">Scheduled & awaiting consultation</p>
        </div>

        {/* Cancelled */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-700 dark:text-rose-400">
            <span className="flex items-center gap-1.5">
              <XCircle className="h-4 w-4" />
              <span>Cancelled</span>
            </span>
            <span>
              {total > 0
                ? Math.round((appointments.cancelledAppointments / total) * 100)
                : 0}
              %
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {appointments.cancelledAppointments}
          </div>
          <p className="text-[11px] text-muted-foreground">Prior client/clinician cancellations</p>
        </div>

        {/* No Show */}
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-800 dark:text-amber-400">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4" />
              <span>No-Show</span>
            </span>
            <span>
              {total > 0
                ? Math.round((appointments.noShowAppointments / total) * 100)
                : 0}
              %
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {appointments.noShowAppointments}
          </div>
          <p className="text-[11px] text-muted-foreground">Missed client appointments</p>
        </div>
      </div>

      {/* Grid: Delivery Mode & Top Services */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Delivery Mode Distribution */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Session Delivery Method
            </h2>
            <p className="text-xs text-muted-foreground">
              Consultation volume split between In-Clinic and Telehealth
            </p>
          </div>

          <div className="space-y-4">
            {/* In-Clinic */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <Building2 className="h-4 w-4 text-cyan-600" />
                  <span>Physical (In-Clinic)</span>
                </span>
                <span className="font-mono text-muted-foreground">
                  {appointments.modeBreakdown.physical} sessions ({physicalPercent}%)
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="bg-cyan-500 h-2 rounded-full transition-all"
                  style={{ width: `${physicalPercent}%` }}
                />
              </div>
            </div>

            {/* Online Telehealth */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  <Video className="h-4 w-4 text-violet-600" />
                  <span>Online (Telehealth / Voice Call)</span>
                </span>
                <span className="font-mono text-muted-foreground">
                  {appointments.modeBreakdown.online} sessions ({onlinePercent}%)
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="bg-violet-500 h-2 rounded-full transition-all"
                  style={{ width: `${onlinePercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Feedback Star Breakdown */}
          <div className="pt-4 border-t border-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                <span>Client Ratings Distribution</span>
              </span>
              <span className="text-xs font-mono font-medium text-muted-foreground">
                {appointments.totalFeedbackCount} total reviews
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 text-center text-xs">
              {[5, 4, 3, 2, 1].map((star) => {
                const count =
                  star === 5
                    ? appointments.ratingDistribution.star5
                    : star === 4
                    ? appointments.ratingDistribution.star4
                    : star === 3
                    ? appointments.ratingDistribution.star3
                    : star === 2
                    ? appointments.ratingDistribution.star2
                    : appointments.ratingDistribution.star1;

                return (
                  <div key={star} className="p-2 rounded-lg bg-muted/50 border border-border">
                    <div className="flex items-center justify-center gap-0.5 text-amber-500 font-bold">
                      <span>{star}</span>
                      <Star className="h-3 w-3 fill-amber-500" />
                    </div>
                    <div className="text-sm font-bold font-mono text-foreground mt-0.5">
                      {count}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Top Services Breakdown */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Top Services Delivered
            </h2>
            <p className="text-xs text-muted-foreground">
              Most frequently booked counselling and therapy services
            </p>
          </div>

          {appointments.topServices.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground border border-dashed rounded-lg">
              No service records found for this period.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                  <tr>
                    <th className="pb-2 font-medium">Service Name</th>
                    <th className="pb-2 font-medium text-right">Sessions</th>
                    <th className="pb-2 font-medium text-right">Est. Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {appointments.topServices.map((srv) => (
                    <tr key={srv.serviceName} className="hover:bg-muted/50 transition-colors">
                      <td className="py-2.5 font-medium text-foreground">
                        {srv.serviceName}
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold text-foreground">
                        {srv.count}
                      </td>
                      <td className="py-2.5 text-right font-mono text-muted-foreground">
                        MYR {srv.revenue.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
