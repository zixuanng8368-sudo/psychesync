import {
  Users,
  ShieldCheck,
  UserCheck,
  UserPlus,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ReportClientMetrics } from "@/type/reports";

interface ReportClientsTabProps {
  clients: ReportClientMetrics;
  isAdmin: boolean;
}

export function ReportClientsTab({
  clients,
  isAdmin,
}: Readonly<ReportClientsTabProps>) {
  const total = clients.totalClients;

  const malePercent =
    total > 0
      ? Math.round((clients.genderBreakdown.male / total) * 100)
      : 0;

  const femalePercent =
    total > 0
      ? Math.round((clients.genderBreakdown.female / total) * 100)
      : 0;

  const unspecifiedGenderPercent =
    total > 0
      ? Math.round((clients.genderBreakdown.unspecified / total) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Clients */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-primary" />
              <span>Assigned Roster</span>
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {clients.totalClients}
          </div>
          <p className="text-[11px] text-muted-foreground">Patients in this clinical scope</p>
        </div>

        {/* Active Clients */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-primary">
            <span className="flex items-center gap-1.5">
              <UserCheck className="h-4 w-4" />
              <span>Active In Treatment</span>
            </span>
            <span>
              {total > 0 ? Math.round((clients.activeClients / total) * 100) : 0}%
            </span>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {clients.activeClients}
          </div>
          <p className="text-[11px] text-muted-foreground">Clients with open clinical cases</p>
        </div>

        {/* Emergency Contact Compliance */}
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4" />
              <span>Safety & Emergency Info</span>
            </span>
            <span>{clients.emergencyContactRate}%</span>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">
            {clients.emergencyContactRate}%
          </div>
          <p className="text-[11px] text-muted-foreground">Clients with verified emergency contacts</p>
        </div>
      </div>

      {/* Demographics & Client List Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gender & Age Breakdown */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Client Demographics
            </h2>
            <p className="text-xs text-muted-foreground">
              Gender distribution and age profile of clients
            </p>
          </div>

          {/* Gender */}
          <div className="space-y-3">
            <span className="text-xs font-medium text-foreground">Gender Split</span>
            <div className="grid grid-cols-3 gap-3">
              {/* Female */}
              <div className="p-3 rounded-lg border border-border bg-muted/30 space-y-1">
                <span className="text-[11px] text-muted-foreground font-medium">Female</span>
                <div className="text-lg font-bold font-mono text-foreground">
                  {clients.genderBreakdown.female} ({femalePercent}%)
                </div>
              </div>
              {/* Male */}
              <div className="p-3 rounded-lg border border-border bg-muted/30 space-y-1">
                <span className="text-[11px] text-muted-foreground font-medium">Male</span>
                <div className="text-lg font-bold font-mono text-foreground">
                  {clients.genderBreakdown.male} ({malePercent}%)
                </div>
              </div>
              {/* Unspecified */}
              <div className="p-3 rounded-lg border border-border bg-muted/30 space-y-1">
                <span className="text-[11px] text-muted-foreground font-medium">Unspecified</span>
                <div className="text-lg font-bold font-mono text-foreground">
                  {clients.genderBreakdown.unspecified} ({unspecifiedGenderPercent}%)
                </div>
              </div>
            </div>
          </div>

          {/* Age Distribution */}
          <div className="space-y-3 pt-3 border-t border-border">
            <span className="text-xs font-medium text-foreground">Age Cohorts</span>
            <div className="space-y-2 text-xs">
              {[
                { label: "Under 18 (Youth)", count: clients.ageGroups.under18 },
                { label: "18 - 25 (Young Adult)", count: clients.ageGroups.age18to25 },
                { label: "26 - 40 (Adult)", count: clients.ageGroups.age26to40 },
                { label: "41 - 60 (Middle Age)", count: clients.ageGroups.age41to60 },
                { label: "60+ (Senior)", count: clients.ageGroups.age60plus },
              ].map((cohort) => {
                const pct = total > 0 ? Math.round((cohort.count / total) * 100) : 0;
                return (
                  <div key={cohort.label} className="space-y-1">
                    <div className="flex justify-between text-muted-foreground">
                      <span>{cohort.label}</span>
                      <span className="font-mono text-foreground font-medium">
                        {cohort.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-primary h-1.5 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Clients Roster */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Clients in Scope
              </h2>
              <p className="text-xs text-muted-foreground">
                Latest client associations and ongoing cases
              </p>
            </div>
            <Button asChild variant="ghost" size="sm" className="text-xs gap-1">
              <Link href={isAdmin ? "/admin/client" : "/dashboard/client"}>
                <span>View Full Roster</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          {clients.recentClients.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground border border-dashed rounded-lg">
              No clients found in this scope.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                  <tr>
                    <th className="pb-2 font-medium">Patient</th>
                    <th className="pb-2 font-medium">Joined</th>
                    <th className="pb-2 font-medium">Active Case</th>
                    <th className="pb-2 font-medium text-right">Sessions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {clients.recentClients.map((c) => (
                    <tr key={c.id} className="hover:bg-muted/50 transition-colors">
                      <td className="py-2.5 font-medium text-foreground">
                        <div>{c.name}</div>
                        {c.email && (
                          <div className="text-[10px] text-muted-foreground">{c.email}</div>
                        )}
                      </td>
                      <td className="py-2.5 text-muted-foreground">{c.joinedDate}</td>
                      <td className="py-2.5">
                        {c.activeCaseTitle ? (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                            {c.activeCaseTitle}
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted-foreground italic">
                            No active case
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold text-foreground">
                        {c.completedSessions}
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
