import { ClientMetrics } from "@/type/clients";
import {
  CalendarCheck,
  FolderHeart,
  ShieldCheck,
  Users,
} from "lucide-react";

interface AdminClientMetricsProps {
  metrics: ClientMetrics;
}

export default function AdminClientMetrics({ metrics }: Readonly<AdminClientMetricsProps>) {
  const {
    totalClients,
    activeCaseCount,
    completedAppointmentsCount,
    emergencyContactRate,
  } = metrics;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Total Registered Clients */}
      <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Users className="h-6 w-6" />
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            Total Patients
          </p>
          <h3 className="text-2xl font-bold tracking-tight text-foreground">
            {totalClients}
          </h3>
          <p className="text-[11px] text-muted-foreground">
            Clinic-wide registered clients
          </p>
        </div>
      </div>

      {/* 2. Active Clinical Cases */}
      <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <FolderHeart className="h-6 w-6" />
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            Active Cases
          </p>
          <h3 className="text-2xl font-bold tracking-tight text-foreground">
            {activeCaseCount}
          </h3>
          <p className="text-[11px] text-muted-foreground">
            Ongoing therapeutic episodes
          </p>
        </div>
      </div>

      {/* 3. Completed Sessions */}
      <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
          <CalendarCheck className="h-6 w-6" />
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            Completed Consultations
          </p>
          <h3 className="text-2xl font-bold tracking-tight text-foreground">
            {completedAppointmentsCount}
          </h3>
          <p className="text-[11px] text-muted-foreground">
            Delivered clinic sessions
          </p>
        </div>
      </div>

      {/* 4. Emergency Governance */}
      <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            Emergency Compliance
          </p>
          <h3 className="text-2xl font-bold tracking-tight text-foreground">
            {emergencyContactRate}%
          </h3>
          <p className="text-[11px] text-muted-foreground">
            Verified safety contacts
          </p>
        </div>
      </div>
    </div>
  );
}
