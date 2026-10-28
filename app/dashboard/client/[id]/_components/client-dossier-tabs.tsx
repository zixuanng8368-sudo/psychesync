"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  User,
  FolderOpen,
  Calendar,
  CreditCard,
  ClipboardList,
} from "lucide-react";
import {
  ClientDossierAppointment,
  ClientDossierCase,
  ClientFinancialSummary,
  ClientInvoice,
  ClientProfileRecord,
} from "@/type/clients";
import { ClinicalNoteItem } from "@/type/clinical-notes";
import {
  AssessmentAssignment,
  AssessmentTemplate,
  AssessmentTrendDataPoint,
} from "@/type/assessment";
import OverviewTab from "./overview-tab";
import PersonalTab from "./personal-tab";
import CasesAndNotesTab from "./cases-and-notes-tab";
import AppointmentsTab from "./appointments-tab";
import BillingTab from "./billing-tab";
import AssessmentsTab from "./assessments-tab";

interface ClientDossierTabsProps {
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
  notesByCaseId: Record<string, ClinicalNoteItem[]>;
  assignedPractitionerName?: string | null;
  templates?: AssessmentTemplate[];
  assessmentAssignments?: AssessmentAssignment[];
  trendData?: AssessmentTrendDataPoint[];
}

type TabKey =
  | "overview"
  | "personal"
  | "cases"
  | "appointments"
  | "billing"
  | "assessments";

export default function ClientDossierTabs({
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
  notesByCaseId,
  assignedPractitionerName,
  templates = [],
  assessmentAssignments = [],
  trendData = [],
}: Readonly<ClientDossierTabsProps>) {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  const tabs: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "personal", label: "Personal", icon: User },
    { key: "cases", label: "Cases & Notes", icon: FolderOpen },
    { key: "appointments", label: "Appointments", icon: Calendar },
    { key: "billing", label: "Billing", icon: CreditCard },
    { key: "assessments", label: "Assessments", icon: ClipboardList },
  ];

  return (
    <div className="space-y-6">
      {/* Carepatron-Style Dossier Tab Navigation Bar */}
      <div className="border-b border-border">
        <nav className="flex space-x-1 sm:space-x-4 overflow-x-auto" aria-label="Client Dossier Tabs">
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
                <Icon className={`h-4 w-4 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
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

        {activeTab === "cases" && (
          <CasesAndNotesTab
            clientId={clientId}
            clientName={clientName}
            cases={cases}
            notesByCaseId={notesByCaseId}
          />
        )}

        {activeTab === "appointments" && (
          <AppointmentsTab
            clientId={clientId}
            clientName={clientName}
            cases={cases}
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

        {activeTab === "assessments" && (
          <AssessmentsTab
            clientId={clientId}
            clientName={clientName}
            templates={templates}
            assignments={assessmentAssignments}
            trendData={trendData}
            cases={cases}
          />
        )}
      </div>
    </div>
  );
}
