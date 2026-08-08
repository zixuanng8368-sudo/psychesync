"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface DashboardChartsProps {
  practitionerCount: number;
  serviceCount: number;
}

const chartConfig = {
  count: {
    label: "Total",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

export default function DashboardCharts({
  practitionerCount,
  serviceCount,
}: Readonly<DashboardChartsProps>) {
  const chartData = [
    {
      category: "Practitioners",
      count: practitionerCount,
    },
    {
      category: "Services",
      count: serviceCount,
    },
  ];

  return (
    <div className="rounded-lg border bg-card p-6">
      <div className="mb-6">
        <h2 className="text-lg font-semibold">
          System Overview
        </h2>

        <p className="text-sm text-muted-foreground">
          Current number of practitioners and services.
        </p>
      </div>

      <ChartContainer
        config={chartConfig}
        className="min-h-[300px] w-full"
      >
        <BarChart
          accessibilityLayer
          data={chartData}
        >
          <CartesianGrid vertical={false} />

          <XAxis
            dataKey="category"
            tickLine={false}
            tickMargin={10}
            axisLine={false}
          />

          <ChartTooltip
            content={<ChartTooltipContent />}
          />

          <Bar
            dataKey="count"
            fill="var(--color-count)"
            radius={4}
          />
        </BarChart>
      </ChartContainer>
    </div>
  );
}