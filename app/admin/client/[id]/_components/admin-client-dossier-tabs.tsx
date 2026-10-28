"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  User,
  FolderOpen,
  Calendar,
  CreditCard,
} from "lucide-react";
import {
  ClientDossierAppointment,
  ClientDossierCase,
  ClientFinancialSummary,
  ClientInvoice,
  ClientProfileRecord,
} from "@/type/clients";
import OverviewTab from "@/app/dashboard/client/[id]/_components/overview-tab";
import PersonalTab from "@/app/dashboard/client/[id]/_components/personal-tab";
import AppointmentsTab from "@/app/dashboard/client/[id]/_components/appointments-tab";
import BillingTab from "@/app/dashboard/client/[id]/_components/billing-tab";
import AdminCasesTab from "./admin-cases-tab";

interface AdminClientDossierTabsProps {
  clientId: string;
  clientName: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string | null;
  phoneNumber: string | null;
  createdAt: string;
  profile?: ClientProfileRecord | null;
  cases: ClientDossierCase[];
  appointments: ClientDossierAppointment[];
  invoices: ClientInvoice[];
  financialSummary: ClientFinancialSummary;
  assignedPractitionerName?: string | null;
}

type TabKey = "overview" | "personal" | "cases" | "appointments" | "billing";

export default function AdminClientDossierTabs({
  clientId,
  clientName,
  firstName,
  middleName,
  lastName,
  email,
  phoneNumber,
  createdAt,
  profile,
  cases,
  appointments,
  invoices,
  financialSummary,
  assignedPractitionerName,
}: Readonly<AdminClientDossierTabsProps>) {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  const tabs: {
    key: TabKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "personal", label: "Personal", icon: User },
    { key: "cases", label: "Cases", icon: FolderOpen },
    { key: "appointments", label: "Appointments", icon: Calendar },
    { key: "billing", label: "Billing", icon: CreditCard },
  ];

  return (
    <div className="space-y-6">
      {/* Carepatron-Style Dossier Tab Navigation Bar */}
      <div className="border-b border-border">
        <nav
          className="flex space-x-1 sm:space-x-4 overflow-x-auto"
          aria-label="Admin Client Dossier Tabs"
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
                {tab.key === "cases" && cases.length > 0 && (
                  <span className="rounded-full bg-muted px-1.5 py-0.2 text-[10px] text-muted-foreground">
                    {cases.length}
                  </span>
                )}
                {tab.key === "appointments" && appointments.length > 0 && (
                  <span className="rounded-full bg-muted px-1.5 py-0.2 text-[10px] text-muted-foreground">
                    {appointments.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Panels */}
      <div>
        {activeTab === "overview" && (
          <OverviewTab
            clientId={clientId}
            clientName={clientName}
            cases={cases}
            appointments={appointments}
            profile={profile}
            financialSummary={financialSummary}
            onNavigateTab={(tab) => setActiveTab(tab as TabKey)}
          />
        )}

        {activeTab === "personal" && (
          <PersonalTab
            clientId={clientId}
            firstName={firstName}
            middleName={middleName}
            lastName={lastName}
            email={email}
            phoneNumber={phoneNumber}
            createdAt={createdAt}
            profile={profile}
            assignedPractitionerName={assignedPractitionerName}
          />
        )}

        {activeTab === "cases" && <AdminCasesTab cases={cases} />}

        {activeTab === "appointments" && (
          <AppointmentsTab
            clientId={clientId}
            appointments={appointments}
          />
        )}

        {activeTab === "billing" && (
          <BillingTab
            clientId={clientId}
            clientName={clientName}
            invoices={invoices}
            financialSummary={financialSummary}
          />
        )}
      </div>
    </div>
  );
}
