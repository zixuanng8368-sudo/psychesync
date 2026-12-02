"use client";

import {
  AdminAppointmentStatusPoint,
  AdminPractitionerWorkloadPoint,
  AdminRevenueTrendPoint,
} from "@/type/dashboard";
import { formatPrice } from "@/util/formatter";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  BarChart,
  Bar,
} from "recharts";
import { TrendingUp, PieChart as PieIcon, Briefcase } from "lucide-react";

interface AdminChartsProps {
  revenueTrend: AdminRevenueTrendPoint[];
  appointmentStatus: AdminAppointmentStatusPoint[];
  practitionerWorkload: AdminPractitionerWorkloadPoint[];
}

export function AdminCharts({
  revenueTrend,
  appointmentStatus,
  practitionerWorkload,
}: AdminChartsProps) {
  const totalAppointments = appointmentStatus.reduce((acc, cur) => acc + cur.count, 0);

  return (
    <div className="space-y-6">
      {/* Top Charts Row: Revenue Trend (2 cols) & Appointment Status (1 col) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* REVENUE TREND */}
        <div className="rounded-xl border bg-card p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between pb-4 border-b">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <h3 className="text-base font-semibold tracking-tight">Revenue & Billing Trend</h3>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Financial collections and paid volume over the selected timeframe.
              </p>
            </div>
          </div>

          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="label"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `RM ${val}`}
                />
                <Tooltip
                  formatter={(value) => [formatPrice(Number(value) || 0), "Revenue"]}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "0.5rem",
                    fontSize: "0.75rem",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#revenueGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* APPOINTMENT STATUS DONUT */}
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b">
            <div>
              <div className="flex items-center gap-2">
                <PieIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-base font-semibold tracking-tight">Session Status Breakdown</h3>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Distribution across {totalAppointments} total sessions.
              </p>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            {totalAppointments === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No appointments in this period.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={appointmentStatus}
                    cx="50%"
                    cy="45%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="count"
                    nameKey="status"
                  >
                    {appointmentStatus.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => [`${val ?? 0} sessions`, String(name ?? "")]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.5rem",
                      fontSize: "0.75rem",
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    iconSize={8}
                    formatter={(value, entry) => (
                      <span className="text-xs text-muted-foreground font-medium">
                        {value}: {(entry?.payload as { count?: number } | undefined)?.count ?? 0}
                      </span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM ROW: PRACTITIONER WORKLOAD ALLOCATION */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b">
          <div>
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-base font-semibold tracking-tight">Clinician Caseload & Capacity</h3>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Comparison of ongoing active client cases versus completed consultations held in this period.
            </p>
          </div>
        </div>

        <div className="h-64 w-full pt-4">
          {practitionerWorkload.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              No clinician records found.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={practitionerWorkload}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "0.5rem",
                    fontSize: "0.75rem",
                  }}
                />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  iconSize={8}
                  formatter={(val) => <span className="text-xs text-muted-foreground">{val}</span>}
                />
                <Bar
                  name="Active Cases"
                  dataKey="activeCases"
                  fill="#3b82f6"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  name="Completed Sessions"
                  dataKey="completedSessions"
                  fill="#0d9488"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
