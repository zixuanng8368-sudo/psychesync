import { AppointmentItem } from "@/type/appointment";
import { InvoiceRecord } from "@/type/billing";
import { ResourceCardItem } from "@/type/resource";

export interface PractitionerDashboardMetrics {
  activeCasesCount: number;
  todayAppointmentsCount: number;
  pendingNotesCount: number;
  unreviewedAssessmentsCount: number;
}

export interface PractitionerPendingNoteItem {
  appointmentId: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  clientName: string;
  clientImage: string | null;
  serviceName: string;
  hasDraftNote: boolean;
}

export interface PractitionerUnreviewedAssessmentItem {
  assignmentId: string;
  templateTitle: string;
  category: string;
  clientName: string;
  clientImage: string | null;
  submittedAt: string | null;
  totalScore: number | null;
  severityLevel: string | null;
  hasCriticalFlag?: boolean;
}

export interface PractitionerUnbilledSessionItem {
  appointmentId: string;
  appointmentDate: string;
  startTime: string;
  clientName: string;
  serviceName: string;
  price: number;
}

export interface PractitionerDashboardData {
  practitionerName: string;
  metrics: PractitionerDashboardMetrics;
  todayAppointments: AppointmentItem[];
  actionItems: {
    unlockedNotes: PractitionerPendingNoteItem[];
    unreviewedAssessments: PractitionerUnreviewedAssessmentItem[];
    unbilledSessions: PractitionerUnbilledSessionItem[];
  };
}

export type AdminDashboardRange = "month" | "30d" | "ytd";

export interface AdminDashboardMetrics {
  totalRevenueCollected: number;
  totalPendingReceivables: number;
  activePractitionersCount: number;
  totalClientsCount: number;
  totalAppointments: number;
  completedAppointmentsCount: number;
  completionRate: number;
}

export interface AdminRevenueTrendPoint {
  label: string;
  revenue: number;
  invoicesCount: number;
}

export interface AdminAppointmentStatusPoint {
  status: string;
  count: number;
  fill: string;
}

export interface AdminPractitionerWorkloadPoint {
  name: string;
  activeCases: number;
  completedSessions: number;
}

export interface AdminDashboardData {
  range: AdminDashboardRange;
  metrics: AdminDashboardMetrics;
  revenueTrend: AdminRevenueTrendPoint[];
  appointmentStatus: AdminAppointmentStatusPoint[];
  practitionerWorkload: AdminPractitionerWorkloadPoint[];
  recentInvoices: InvoiceRecord[];
}

export interface ClientUpcomingSession {
  id: string;
  case_id?: string | null;
  appointment_date: string;
  start_time: string;
  end_time: string;
  appointment_status: string;
  google_meet_url: string | null;
  practitioner: {
    id: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    image: string | null;
    specialization?: string | null;
  } | null;
  service: {
    id: string;
    service_name: string;
    duration: number;
    price: number;
  } | null;
  service_mode: {
    id: string;
    service_method: "ONLINE" | "PHYSICAL" | "BOTH" | "HYBRID";
  } | null;
}

export interface ClientPendingAssessmentItem {
  id: string;
  templateId: string;
  title: string;
  category: string;
  estimatedMinutes?: number | null;
  dueDate: string | null;
  assignedAt: string;
}

export interface ClientUnpaidInvoiceItem {
  id: string;
  invoiceNumber: string | number;
  invoiceDate: string;
  totalAmount: number;
  status: string;
}

export interface ClientResourceSummary {
  id: string;
  title: string;
  description: string;
  category: string;
  resource_type: string;
  image_url: string | null;
  created_at: string;
  author_name: string;
}

export interface ClientDashboardData {
  clientName: string;
  upcomingSession: ClientUpcomingSession | null;
  pendingAssessments: ClientPendingAssessmentItem[];
  unpaidInvoices: ClientUnpaidInvoiceItem[];
  primaryConversation: {
    id: string;
    practitionerName: string;
    practitionerImage: string | null;
  } | null;
  recentResources: ClientResourceSummary[];
}
