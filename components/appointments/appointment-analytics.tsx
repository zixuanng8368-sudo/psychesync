"use client";

import { useMemo } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  TrendingUp,
  Video,
  Building2,
} from "lucide-react";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { PieChart, Pie, Cell, Label } from "recharts";
import { AppointmentItem } from "@/type/appointment";

interface AppointmentAnalyticsProps {
  appointments: AppointmentItem[];
  dateRangeLabel: string;
}

const statusChartConfig = {
  confirmed: {
    label: "Upcoming / Confirmed",
    color: "#3b82f6", // Blue
  },
  completed: {
    label: "Completed",
    color: "#10b981", // Emerald
  },
  no_show: {
    label: "No Show",
    color: "#f59e0b", // Amber
  },
  cancelled: {
    label: "Cancelled / Rejected",
    color: "#ef4444", // Red
  },
} satisfies ChartConfig;

const modeChartConfig = {
  online: {
    label: "Online (Telehealth)",
    color: "#8b5cf6", // Violet
  },
  physical: {
    label: "Physical (In-Clinic)",
    color: "#06b6d4", // Cyan
  },
  hybrid: {
    label: "Hybrid / Both",
    color: "#ec4899", // Pink
  },
} satisfies ChartConfig;

export function AppointmentAnalytics({
  appointments,
  dateRangeLabel,
}: Readonly<AppointmentAnalyticsProps>) {
  const totalCount = appointments.length;

  // Status metrics
  const statusStats = useMemo(() => {
    let confirmed = 0;
    let completed = 0;
    let noShow = 0;
    let cancelled = 0;

    for (const a of appointments) {
      const s = a.appointment_status;
      if (s === "CONFIRMED") confirmed++;
      else if (s === "COMPLETED") completed++;
      else if (s === "NO_SHOW" || s === "NO SHOW") noShow++;
      else if (s === "CANCEL" || s === "REJECTED") cancelled++;
    }

    return { confirmed, completed, noShow, cancelled };
  }, [appointments]);

  // Mode metrics
  const modeStats = useMemo(() => {
    let online = 0;
    let physical = 0;
    let hybrid = 0;

    for (const a of appointments) {
      const m = a.service_mode?.service_method;
      if (m === "ONLINE") online++;
      else if (m === "PHYSICAL") physical++;
      else hybrid++;
    }

    return { online, physical, hybrid };
  }, [appointments]);

  // Status donut data
  const statusChartData = useMemo(() => {
    const data = [
      {
        name: "confirmed",
        label: "Upcoming",
        value: statusStats.confirmed,
        fill: statusChartConfig.confirmed.color,
      },
      {
        name: "completed",
        label: "Completed",
        value: statusStats.completed,
        fill: statusChartConfig.completed.color,
      },
      {
        name: "no_show",
        label: "No Show",
        value: statusStats.noShow,
        fill: statusChartConfig.no_show.color,
      },
      {
        name: "cancelled",
        label: "Cancelled",
        value: statusStats.cancelled,
        fill: statusChartConfig.cancelled.color,
      },
    ].filter((item) => item.value > 0);

    return data.length > 0
      ? data
      : [{ name: "none", label: "No Sessions", value: 1, fill: "#e2e8f0" }];
  }, [statusStats]);

  // Mode donut data
  const modeChartData = useMemo(() => {
    const data = [
      {
        name: "online",
        label: "Online",
        value: modeStats.online,
        fill: modeChartConfig.online.color,
      },
      {
        name: "physical",
        label: "Physical",
        value: modeStats.physical,
        fill: modeChartConfig.physical.color,
      },
      {
        name: "hybrid",
        label: "Hybrid",
        value: modeStats.hybrid,
        fill: modeChartConfig.hybrid.color,
      },
    ].filter((item) => item.value > 0);

    return data.length > 0
      ? data
      : [{ name: "none", label: "No Sessions", value: 1, fill: "#e2e8f0" }];
  }, [modeStats]);

  // Completion rate calculation
  const completedRate = useMemo(() => {
    const resolved =
      statusStats.completed + statusStats.noShow + statusStats.cancelled;
    if (resolved === 0) {
      return totalCount > 0 ? "100%" : "—";
    }
    return `${Math.round((statusStats.completed / resolved) * 100)}%`;
  }, [statusStats, totalCount]);

  // Today sessions count
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const todaySessionsCount = useMemo(() => {
    return appointments.filter(
      (a) => a.appointment_date === todayStr && a.appointment_status !== "CANCEL",
    ).length;
  }, [appointments, todayStr]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      {/* Stat Metric Cards (Column 1) */}
      <div className="flex flex-col gap-3 justify-between">
        {/* Today's Appointments */}
        <div className="rounded-xl border bg-card p-4 shadow-sm flex items-center gap-3.5">
          <div className="rounded-lg bg-blue-500/10 p-2.5 text-blue-600 dark:text-blue-400">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">
              Today's Sessions
            </p>
            <h3 className="text-2xl font-bold tracking-tight">
              {todaySessionsCount}
            </h3>
          </div>
        </div>

        {/* Total In Active View */}
        <div className="rounded-xl border bg-card p-4 shadow-sm flex items-center gap-3.5">
          <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium truncate max-w-[170px]">
              In Selected Period
            </p>
            <h3 className="text-2xl font-bold tracking-tight">{totalCount}</h3>
          </div>
        </div>

        {/* Completion Rate */}
        <div className="rounded-xl border bg-card p-4 shadow-sm flex items-center gap-3.5">
          <div className="rounded-lg bg-emerald-500/10 p-2.5 text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">
              Completion Rate
            </p>
            <h3 className="text-2xl font-bold tracking-tight">
              {completedRate}
            </h3>
          </div>
        </div>
      </div>

      {/* Donut Chart 1: Status Distribution (Columns 2 & 3 / span 2 or 1.5) */}
      <div className="rounded-xl border bg-card p-4 shadow-sm flex flex-col md:col-span-2">
        <div className="flex items-center justify-between pb-2 border-b mb-2">
          <div>
            <h4 className="text-sm font-semibold tracking-tight">
              Appointment Status
            </h4>
            <p className="text-[11px] text-muted-foreground truncate">
              {dateRangeLabel}
            </p>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {totalCount} total
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-around flex-1 gap-4 pt-1">
          <div className="h-[140px] w-[140px] flex items-center justify-center relative">
            <ChartContainer
              config={statusChartConfig}
              className="h-[140px] w-[140px] aspect-square"
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel />}
                />
                <Pie
                  data={statusChartData}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={42}
                  outerRadius={62}
                  strokeWidth={2}
                >
                  {statusChartData.map((entry, index) => (
                    <Cell key={`status-cell-${index}`} fill={entry.fill} />
                  ))}
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text
                            x={viewBox.cx}
                            y={viewBox.cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={viewBox.cx}
                              y={viewBox.cy}
                              className="fill-foreground text-lg font-bold"
                            >
                              {totalCount}
                            </tspan>
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy || 0) + 14}
                              className="fill-muted-foreground text-[10px]"
                            >
                              sessions
                            </tspan>
                          </text>
                        );
                      }
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>
          </div>

          {/* Status Legend & Breakdown */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500 shrink-0" />
              <span className="text-muted-foreground">Upcoming:</span>
              <span className="font-semibold">{statusStats.confirmed}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="text-muted-foreground">Completed:</span>
              <span className="font-semibold">{statusStats.completed}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0" />
              <span className="text-muted-foreground">No Show:</span>
              <span className="font-semibold">{statusStats.noShow}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500 shrink-0" />
              <span className="text-muted-foreground">Cancelled:</span>
              <span className="font-semibold">{statusStats.cancelled}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Donut Chart 2: Consultation Mode (Column 4) */}
      <div className="rounded-xl border bg-card p-4 shadow-sm flex flex-col">
        <div className="flex items-center justify-between pb-2 border-b mb-2">
          <div>
            <h4 className="text-sm font-semibold tracking-tight">
              Service Delivery
            </h4>
            <p className="text-[11px] text-muted-foreground">Online vs Physical</p>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center flex-1 gap-2">
          <div className="h-[120px] w-[120px] flex items-center justify-center">
            <ChartContainer
              config={modeChartConfig}
              className="h-[120px] w-[120px] aspect-square"
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel />}
                />
                <Pie
                  data={modeChartData}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={36}
                  outerRadius={52}
                  strokeWidth={2}
                >
                  {modeChartData.map((entry, index) => (
                    <Cell key={`mode-cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
          </div>

          {/* Mode Legend */}
          <div className="flex items-center justify-center gap-4 text-xs pt-1">
            <div className="flex items-center gap-1.5">
              <Video className="h-3 w-3 text-violet-500" />
              <span className="text-muted-foreground">Online:</span>
              <span className="font-semibold">{modeStats.online}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Building2 className="h-3 w-3 text-cyan-500" />
              <span className="text-muted-foreground">In-Clinic:</span>
              <span className="font-semibold">{modeStats.physical}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
