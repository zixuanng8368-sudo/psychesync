export type ReportTimeRange =
  | "all"
  | "today"
  | "last_30_days"
  | "this_month"
  | "this_quarter"
  | "this_year";

export interface ReportFilterParams {
  practitionerId?: string;
  timeRange?: ReportTimeRange;
  startDate?: string;
  endDate?: string;
}

export interface ReportFinancialMetrics {
  totalRevenueCollected: number;
  totalPendingReceivables: number;
  settlementRate: number;
  totalInvoicesIssued: number;
  totalPaidInvoices: number;
  totalUnbilledAppointments: number;
  unbilledPotentialRevenue: number;
  paymentMethodBreakdown: {
    onlineBanking: number;
    card: number;
    cash: number;
  };
  recentInvoices: Array<{
    id: string;
    invoiceNumber: number | string;
    date: string;
    clientName: string;
    amount: number;
    status: string;
  }>;
}

export interface ReportClientMetrics {
  totalClients: number;
  activeClients: number;
  newClientsCount: number;
  emergencyContactRate: number;
  genderBreakdown: {
    male: number;
    female: number;
    unspecified: number;
  };
  ageGroups: {
    under18: number;
    age18to25: number;
    age26to40: number;
    age41to60: number;
    age60plus: number;
    unspecified: number;
  };
  recentClients: Array<{
    id: string;
    name: string;
    email: string | null;
    joinedDate: string;
    activeCaseTitle: string | null;
    completedSessions: number;
  }>;
}

export interface ReportAppointmentMetrics {
  totalAppointments: number;
  completedAppointments: number;
  confirmedAppointments: number;
  cancelledAppointments: number;
  noShowAppointments: number;
  completionRate: number;
  cancellationRate: number;
  modeBreakdown: {
    physical: number;
    online: number;
    both: number;
  };
  topServices: Array<{
    serviceName: string;
    count: number;
    revenue: number;
  }>;
  averageRating: number | null;
  totalFeedbackCount: number;
  ratingDistribution: {
    star5: number;
    star4: number;
    star3: number;
    star2: number;
    star1: number;
  };
}

export interface ReportCaseMetrics {
  totalCases: number;
  openCases: number;
  closedCases: number;
  resolutionRate: number;
  topDiagnoses: Array<{
    diagnosis: string;
    count: number;
  }>;
}

export interface PractitionerDropdownOption {
  id: string;
  name: string;
  email: string | null;
  specialization: string | null;
}

export interface ComprehensiveReportData {
  financial: ReportFinancialMetrics;
  clients: ReportClientMetrics;
  appointments: ReportAppointmentMetrics;
  cases: ReportCaseMetrics;
  scopedPractitioner: PractitionerDropdownOption | null;
  isClinicWide: boolean;
  filterTimeRange: ReportTimeRange;
  dateRangeLabel: string;
}
