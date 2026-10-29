"use client";

import { useState } from "react";
import {
  DollarSign,
  CalendarCheck,
  Users,
  FolderOpen,
} from "lucide-react";
import { ComprehensiveReportData } from "@/type/reports";
import { ReportFinancialTab } from "./report-financial-tab";
import { ReportAppointmentsTab } from "./report-appointments-tab";
import { ReportClientsTab } from "./report-clients-tab";
import { ReportCasesTab } from "./report-cases-tab";

interface ReportTabsProps {
  data: ComprehensiveReportData;
  isAdmin: boolean;
}

type TabKey = "financial" | "appointments" | "clients" | "cases";

export function ReportTabs({ data, isAdmin }: Readonly<ReportTabsProps>) {
  const [activeTab, setActiveTab] = useState<TabKey>("financial");

  const tabs: {
    key: TabKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: "financial", label: "Financials & Revenue", icon: DollarSign },
    { key: "appointments", label: "Consultations & Services", icon: CalendarCheck },
    { key: "clients", label: "Client Demographics", icon: Users },
    { key: "cases", label: "Clinical Cases", icon: FolderOpen },
  ];

  return (
    <div className="space-y-6">
      {/* Tab Navigation Strip */}
      <div className="border-b border-border print:hidden">
        <nav
          className="flex space-x-1 sm:space-x-4 overflow-x-auto"
          aria-label="Reporting Tabs"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 py-3 px-3 sm:px-4 text-xs sm:text-sm font-medium border-b-2 transition-all whitespace-nowrap ${
                  isActive
                    ? "border-primary text-primary font-semibold"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Panels */}
      <div>
        {activeTab === "financial" && (
          <ReportFinancialTab financial={data.financial} isAdmin={isAdmin} />
        )}
        {activeTab === "appointments" && (
          <ReportAppointmentsTab appointments={data.appointments} />
        )}
        {activeTab === "clients" && (
          <ReportClientsTab clients={data.clients} isAdmin={isAdmin} />
        )}
        {activeTab === "cases" && <ReportCasesTab cases={data.cases} />}
      </div>
    </div>
  );
}
