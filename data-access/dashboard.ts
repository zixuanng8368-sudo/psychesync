import "server-only";

import { cache } from "react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  AdminAppointmentStatusPoint,
  AdminDashboardData,
  AdminDashboardRange,
  AdminPractitionerWorkloadPoint,
  AdminRevenueTrendPoint,
  ClientDashboardData,
  ClientPendingAssessmentItem,
  ClientResourceSummary,
  ClientUnpaidInvoiceItem,
  ClientUpcomingSession,
  PractitionerDashboardData,
  PractitionerPendingNoteItem,
  PractitionerUnbilledSessionItem,
  PractitionerUnreviewedAssessmentItem,
} from "@/type/dashboard";
import { AppointmentItem } from "@/type/appointment";
import { InvoiceRecord } from "@/type/billing";
import { ResourceCardItem } from "@/type/resource";

/**
 * Returns formatted date string YYYY-MM-DD in Asia/Kuala_Lumpur or local time
 */
function getTodayDateString(offsetDays = 0): string {
  const d = new Date();
  if (offsetDays !== 0) {
    d.setDate(d.getDate() + offsetDays);
  }
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/**
 * Practitioner Dashboard Data Fetcher
 */
export const getPractitionerDashboardData = cache(
  async (): Promise<{ data: PractitionerDashboardData | null; error: string | null }> => {
    try {
      const { userProfileId, user } = await requireRole(["PRACTITIONER"]);
      const supabase = await createClient();

      const todayStr = getTodayDateString(0);
      const fourteenDaysAgoStr = getTodayDateString(-14);

      // 1. Fetch practitioner's display name
      const { data: profile } = await supabase
        .from("user_profile")
        .select("first_name, last_name")
        .eq("id", userProfileId)
        .single();

      const practitionerName = profile
        ? [profile.first_name, profile.last_name].filter(Boolean).join(" ")
        : user.email?.split("@")[0] || "Clinician";

      // 2. Parallel queries for caseload metrics and today's schedule
      const [
        activeCasesRes,
        todayApptsRes,
        pastTwoWeeksApptsRes,
        unreviewedAssessmentsRes,
        unbilledApptsRes,
      ] = await Promise.all([
        // Active Cases
        supabase
          .from("case")
          .select("id", { count: "exact", head: true })
          .eq("practitioner_id", userProfileId)
          .eq("case_status", "OPEN"),

        // Today's Appointments
        supabase
          .from("appointment")
          .select(
            `
            id,
            case_id,
            appointment_date,
            start_time,
            end_time,
            occupied_start,
            occupied_end,
            google_meet_url,
            appointment_status,
            billing_status,
            client:user_profile!appointment_client_id_fkey (
              id,
              first_name,
              middle_name,
              last_name,
              image,
              email,
              phone_number
            ),
            practitioner:user_profile!appointment_practitioner_id_fkey (
              id,
              first_name,
              middle_name,
              last_name,
              image,
              email
            ),
            service:service!appointment_service_id_fkey (
              id,
              service_name,
              duration,
              price
            ),
            service_mode:service_mode!appointment_service_mode_id_fkey (
              id,
              service_method
            )
          `
          )
          .eq("practitioner_id", userProfileId)
          .eq("appointment_date", todayStr)
          .order("start_time", { ascending: true }),

        // Past 14 days completed/conducted appointments for SOAP note check
        supabase
          .from("appointment")
          .select(
            `
            id,
            appointment_date,
            start_time,
            end_time,
            client:user_profile!appointment_client_id_fkey (
              first_name,
              last_name,
              image
            ),
            service:service!appointment_service_id_fkey (
              service_name
            ),
            clinical_notes:clinical_notes (
              id,
              is_locked
            )
          `
          )
          .eq("practitioner_id", userProfileId)
          .gte("appointment_date", fourteenDaysAgoStr)
          .lte("appointment_date", todayStr)
          .in("appointment_status", ["COMPLETED", "CONFIRMED"])
          .order("appointment_date", { ascending: false }),

        // Completed assessments awaiting clinician review/sharing
        supabase
          .from("assessment_assignment")
          .select(
            `
            id,
            completed_at,
            template:assessment_template (
              title,
              category
            ),
            client:user_profile!assessment_assignment_client_id_fkey (
              first_name,
              last_name,
              image
            ),
            response:assessment_response (
              id,
              total_score,
              severity_level,
              has_critical_flag,
              reviewed_at
            )
          `
          )
          .eq("practitioner_id", userProfileId)
          .eq("status", "COMPLETED")
          .gte("completed_at", `${fourteenDaysAgoStr}T00:00:00Z`)
          .order("completed_at", { ascending: false }),

        // Unbilled completed sessions
        supabase
          .from("appointment")
          .select(
            `
            id,
            appointment_date,
            start_time,
            client:user_profile!appointment_client_id_fkey (
              first_name,
              last_name
            ),
            service:service!appointment_service_id_fkey (
              service_name,
              price
            )
          `
          )
          .eq("practitioner_id", userProfileId)
          .eq("appointment_status", "COMPLETED")
          .eq("billing_status", "UNBILLED")
          .order("appointment_date", { ascending: false })
          .limit(5),
      ]);

      // Normalize today's appointments
      const todayAppointments: AppointmentItem[] =
        (todayApptsRes.data as unknown as AppointmentItem[]) || [];

      // Calculate pending notes: appointments without note or with is_locked = false
      const unlockedNotes: PractitionerPendingNoteItem[] = [];
      (pastTwoWeeksApptsRes.data || []).forEach((item: any) => {
        const notesArr = Array.isArray(item.clinical_notes)
          ? item.clinical_notes
          : item.clinical_notes
          ? [item.clinical_notes]
          : [];
        const isLocked = notesArr.some((n: any) => n.is_locked === true);
        const hasDraft = notesArr.some((n: any) => n.is_locked === false);

        if (!isLocked) {
          const clientName = [item.client?.first_name, item.client?.last_name]
            .filter(Boolean)
            .join(" ") || "Client";

          unlockedNotes.push({
            appointmentId: item.id,
            appointmentDate: item.appointment_date,
            startTime: item.start_time,
            endTime: item.end_time,
            clientName,
            clientImage: item.client?.image || null,
            serviceName: item.service?.service_name || "Counselling Session",
            hasDraftNote: hasDraft,
          });
        }
      });

      // Calculate unreviewed assessments: status is COMPLETED and response.reviewed_at is null
      const unreviewedAssessments: PractitionerUnreviewedAssessmentItem[] = [];
      (unreviewedAssessmentsRes.data || []).forEach((item: any) => {
        const resp = Array.isArray(item.response)
          ? item.response[0]
          : item.response;
        if (!resp?.reviewed_at) {
          const clientName = [item.client?.first_name, item.client?.last_name]
            .filter(Boolean)
            .join(" ") || "Client";

          unreviewedAssessments.push({
            assignmentId: item.id,
            templateTitle: item.template?.title || "Psychometric Questionnaire",
            category: item.template?.category || "Standard",
            clientName,
            clientImage: item.client?.image || null,
            submittedAt: item.completed_at || null,
            totalScore: resp?.total_score ?? null,
            severityLevel: resp?.severity_level ?? null,
            hasCriticalFlag: Boolean(resp?.has_critical_flag),
          });
        }
      });

      // Calculate unbilled sessions
      const unbilledSessions: PractitionerUnbilledSessionItem[] = (
        unbilledApptsRes.data || []
      ).map((item: any) => {
        const clientName = [item.client?.first_name, item.client?.last_name]
          .filter(Boolean)
          .join(" ") || "Client";
        return {
          appointmentId: item.id,
          appointmentDate: item.appointment_date,
          startTime: item.start_time,
          clientName,
          serviceName: item.service?.service_name || "Consultation",
          price: Number(item.service?.price) || 0,
        };
      });

      const metrics = {
        activeCasesCount: activeCasesRes.count ?? 0,
        todayAppointmentsCount: todayAppointments.length,
        pendingNotesCount: unlockedNotes.length,
        unreviewedAssessmentsCount: unreviewedAssessments.length,
      };

      return {
        data: {
          practitionerName,
          metrics,
          todayAppointments,
          actionItems: {
            unlockedNotes: unlockedNotes.slice(0, 5),
            unreviewedAssessments: unreviewedAssessments.slice(0, 5),
            unbilledSessions,
          },
        },
        error: null,
      };
    } catch (err: unknown) {
      console.error("Error in getPractitionerDashboardData:", err);
      return {
        data: null,
        error: err instanceof Error ? err.message : "Failed to load dashboard",
      };
    }
  }
);

/**
 * Admin Dashboard Data Fetcher with Period Filtering
 */
export const getAdminDashboardData = cache(
  async (
    range: AdminDashboardRange = "month"
  ): Promise<{ data: AdminDashboardData | null; error: string | null }> => {
    try {
      await requireRole(["ADMIN"]);
      const supabase = await createClient();

      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();

      let startDateStr: string;
      const todayStr = getTodayDateString(0);

      if (range === "30d") {
        startDateStr = getTodayDateString(-30);
      } else if (range === "ytd") {
        startDateStr = `${currentYear}-01-01`;
      } else {
        // "month" (default) -> 1st day of current month
        const monthPad = String(currentMonth + 1).padStart(2, "0");
        startDateStr = `${currentYear}-${monthPad}-01`;
      }

      // Parallel queries for Admin dashboard metrics
      const [
        practitionersCountRes,
        clientsCountRes,
        invoicesRes,
        paymentsRes,
        appointmentsRes,
        allPractitionersRes,
        casesRes,
      ] = await Promise.all([
        supabase
          .from("user_profile")
          .select("id", { count: "exact", head: true })
          .eq("role", "PRACTITIONER"),
        supabase
          .from("user_profile")
          .select("id", { count: "exact", head: true })
          .eq("role", "CLIENT"),
        // Invoices with dates
        supabase
          .from("invoice")
          .select(
            `
            id,
            invoice_number,
            invoice_date,
            subtotal,
            discount_amount,
            total_amount,
            invoice_status,
            client_id,
            created_at,
            client:user_profile!invoice_client_id_fkey (
              id,
              first_name,
              last_name,
              email,
              image
            )
          `
          )
          .order("created_at", { ascending: false }),
        // Completed payments
        supabase
          .from("payment")
          .select("id, amount_paid, payment_method, created_at, payment_status")
          .eq("payment_status", "COMPLETED"),
        // Appointments in range
        supabase
          .from("appointment")
          .select("id, appointment_date, appointment_status, practitioner_id")
          .gte("appointment_date", startDateStr)
          .lte("appointment_date", todayStr),
        // Practitioner profiles for workload chart
        supabase
          .from("user_profile")
          .select("id, first_name, last_name")
          .eq("role", "PRACTITIONER"),
        // Active Cases
        supabase.from("case").select("id, practitioner_id, case_status"),
      ]);

      const allInvoices = (invoicesRes.data as unknown as InvoiceRecord[]) || [];
      const allPayments = paymentsRes.data || [];
      const appointments = appointmentsRes.data || [];
      const activePractitionersCount = practitionersCountRes.count ?? 0;
      const totalClientsCount = clientsCountRes.count ?? 0;

      // Filter invoices for selected range
      const rangeInvoices = allInvoices.filter((inv) => {
        const invDate = inv.invoice_date?.slice(0, 10);
        return invDate >= startDateStr && invDate <= todayStr;
      });

      // Filter payments for selected range
      const rangePayments = allPayments.filter((p) => {
        const pDate = p.created_at?.slice(0, 10);
        return pDate >= startDateStr && pDate <= todayStr;
      });

      const totalRevenueCollected = rangePayments.reduce(
        (sum, p) => sum + (Number(p.amount_paid) || 0),
        0
      );

      const totalPendingReceivables = rangeInvoices
        .filter((inv) => inv.invoice_status === "ISSUED")
        .reduce((sum, inv) => sum + (Number(inv.total_amount) || 0), 0);

      const totalAppointments = appointments.length;
      const completedAppointmentsCount = appointments.filter(
        (a) => a.appointment_status === "COMPLETED"
      ).length;
      const completionRate =
        totalAppointments > 0
          ? Math.round((completedAppointmentsCount / totalAppointments) * 100)
          : 100;

      // Appointment Status Distribution (for Recharts Pie)
      const statusCounts: Record<string, number> = {
        COMPLETED: 0,
        CONFIRMED: 0,
        CANCEL: 0,
        NO_SHOW: 0,
      };

      appointments.forEach((a) => {
        const s = a.appointment_status === "NO SHOW" ? "NO_SHOW" : a.appointment_status;
        if (statusCounts[s] !== undefined) {
          statusCounts[s]++;
        }
      });

      const appointmentStatus: AdminAppointmentStatusPoint[] = [
        { status: "Completed", count: statusCounts.COMPLETED, fill: "#0d9488" }, // teal
        { status: "Confirmed", count: statusCounts.CONFIRMED, fill: "#0284c7" }, // blue
        { status: "Cancelled", count: statusCounts.CANCEL, fill: "#f43f5e" },    // rose
        { status: "No Show", count: statusCounts.NO_SHOW, fill: "#eab308" },      // amber
      ];

      // Revenue Trend Points
      const revenueTrend: AdminRevenueTrendPoint[] = [];

      if (range === "ytd") {
        // Group by month Jan..Dec
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const monthlyBuckets: Record<number, { revenue: number; count: number }> = {};
        for (let m = 0; m <= currentMonth; m++) {
          monthlyBuckets[m] = { revenue: 0, count: 0 };
        }

        rangePayments.forEach((p) => {
          const d = new Date(p.created_at);
          const m = d.getMonth();
          if (monthlyBuckets[m]) {
            monthlyBuckets[m].revenue += Number(p.amount_paid) || 0;
            monthlyBuckets[m].count++;
          }
        });

        for (let m = 0; m <= currentMonth; m++) {
          revenueTrend.push({
            label: monthNames[m],
            revenue: monthlyBuckets[m].revenue,
            invoicesCount: monthlyBuckets[m].count,
          });
        }
      } else {
        // 4-week bucket distribution for month/30d
        const weekBuckets = [
          { label: "Wk 1", revenue: 0, invoicesCount: 0 },
          { label: "Wk 2", revenue: 0, invoicesCount: 0 },
          { label: "Wk 3", revenue: 0, invoicesCount: 0 },
          { label: "Wk 4", revenue: 0, invoicesCount: 0 },
        ];

        rangePayments.forEach((p) => {
          const d = new Date(p.created_at);
          const day = d.getDate();
          const bucketIdx = Math.min(Math.floor((day - 1) / 7), 3);
          weekBuckets[bucketIdx].revenue += Number(p.amount_paid) || 0;
          weekBuckets[bucketIdx].invoicesCount++;
        });

        revenueTrend.push(...weekBuckets);
      }

      // Practitioner Workload Points
      const allCases = casesRes.data || [];
      const practitionerWorkload: AdminPractitionerWorkloadPoint[] = (
        allPractitionersRes.data || []
      ).map((prac) => {
        const name = [prac.first_name, prac.last_name].filter(Boolean).join(" ") || "Clinician";
        const activeCases = allCases.filter(
          (c) => c.practitioner_id === prac.id && c.case_status === "OPEN"
        ).length;
        const completedSessions = appointments.filter(
          (a) => a.practitioner_id === prac.id && a.appointment_status === "COMPLETED"
        ).length;

        return {
          name,
          activeCases,
          completedSessions,
        };
      });

      return {
        data: {
          range,
          metrics: {
            totalRevenueCollected,
            totalPendingReceivables,
            activePractitionersCount,
            totalClientsCount,
            totalAppointments,
            completedAppointmentsCount,
            completionRate,
          },
          revenueTrend,
          appointmentStatus,
          practitionerWorkload,
          recentInvoices: allInvoices.slice(0, 5),
        },
        error: null,
      };
    } catch (err: unknown) {
      console.error("Error in getAdminDashboardData:", err);
      return {
        data: null,
        error: err instanceof Error ? err.message : "Failed to load admin metrics",
      };
    }
  }
);

/**
 * Client Portal Dashboard Data Fetcher
 */
export const getClientDashboardData = cache(
  async (): Promise<{ data: ClientDashboardData | null; error: string | null }> => {
    try {
      const { userProfileId, user } = await requireRole(["CLIENT"]);
      const supabase = await createClient();

      const todayStr = getTodayDateString(0);

      // 1. Fetch client's name
      const { data: profile } = await supabase
        .from("user_profile")
        .select("first_name, last_name")
        .eq("id", userProfileId)
        .single();

      const clientName = profile
        ? [profile.first_name, profile.last_name].filter(Boolean).join(" ")
        : user.email?.split("@")[0] || "Client";

      // 2. Parallel queries for upcoming session, assessments, unpaid invoices, conversation, and resources
      const [
        upcomingApptRes,
        pendingAssessmentsRes,
        invoicesRes,
        conversationRes,
        resourcesRes,
      ] = await Promise.all([
        // Single next upcoming confirmed appointment
        supabase
          .from("appointment")
          .select(
            `
            id,
            case_id,
            appointment_date,
            start_time,
            end_time,
            appointment_status,
            google_meet_url,
            practitioner:user_profile!appointment_practitioner_id_fkey (
              id,
              first_name,
              middle_name,
              last_name,
              image,
              practitioner_profile:practitioner_profile (
                specialization
              )
            ),
            service:service!appointment_service_id_fkey (
              id,
              service_name,
              duration,
              price
            ),
            service_mode:service_mode!appointment_service_mode_id_fkey (
              id,
              service_method
            )
          `
          )
          .eq("client_id", userProfileId)
          .gte("appointment_date", todayStr)
          .eq("appointment_status", "CONFIRMED")
          .order("appointment_date", { ascending: true })
          .order("start_time", { ascending: true })
          .limit(1)
          .maybeSingle(),

        // Pending assessments assigned to client
        supabase
          .from("assessment_assignment")
          .select(
            `
            id,
            template_id,
            due_date,
            assigned_at,
            template:assessment_template (
              id,
              title,
              category,
              estimated_minutes
            )
          `
          )
          .eq("client_id", userProfileId)
          .eq("status", "PENDING")
          .order("assigned_at", { ascending: false })
          .limit(4),

        // Unpaid issued invoices
        supabase
          .from("invoice")
          .select("id, invoice_number, invoice_date, total_amount, invoice_status, client_id")
          .eq("invoice_status", "ISSUED")
          .order("invoice_date", { ascending: false }),

        // Primary active conversation with practitioner
        supabase
          .from("conversation")
          .select(
            `
            id,
            practitioner:user_profile!conversation_practitioner_id_fkey (
              id,
              first_name,
              last_name,
              image
            )
          `
          )
          .eq("client_id", userProfileId)
          .eq("status", "ACTIVE")
          .order("last_message_at", { ascending: false })
          .limit(1)
          .maybeSingle(),

        // Recent 3 published psychoeducational resources
        supabase
          .from("resource")
          .select(
            `
            id,
            title,
            description,
            category,
            resource_type,
            image_url,
            created_at,
            author:user_profile!resource_practitioner_id_fkey (
              first_name,
              last_name
            )
          `
          )
          .eq("status", "PUBLISHED")
          .order("created_at", { ascending: false })
          .limit(3),
      ]);

      // Normalize upcoming session
      let upcomingSession: ClientUpcomingSession | null = null;
      if (upcomingApptRes.data) {
        const raw = upcomingApptRes.data as any;
        const prof = Array.isArray(raw.practitioner?.practitioner_profile)
          ? raw.practitioner.practitioner_profile[0]
          : raw.practitioner?.practitioner_profile;

        upcomingSession = {
          id: raw.id,
          case_id: raw.case_id,
          appointment_date: raw.appointment_date,
          start_time: raw.start_time,
          end_time: raw.end_time,
          appointment_status: raw.appointment_status,
          google_meet_url: raw.google_meet_url,
          practitioner: raw.practitioner
            ? {
                id: raw.practitioner.id,
                first_name: raw.practitioner.first_name,
                middle_name: raw.practitioner.middle_name,
                last_name: raw.practitioner.last_name,
                image: raw.practitioner.image,
                specialization: prof?.specialization || null,
              }
            : null,
          service: raw.service || null,
          service_mode: raw.service_mode || null,
        };
      }

      // Pending assessments list
      const pendingAssessments: ClientPendingAssessmentItem[] = (
        pendingAssessmentsRes.data || []
      ).map((item: any) => ({
        id: item.id,
        templateId: item.template_id,
        title: item.template?.title || "Clinical Questionnaire",
        category: item.template?.category || "Standard",
        estimatedMinutes: item.template?.estimated_minutes ?? null,
        dueDate: item.due_date || null,
        assignedAt: item.assigned_at,
      }));

      // Filter invoices for client (checking client_id or unlinked fallback)
      const unpaidInvoices: ClientUnpaidInvoiceItem[] = (invoicesRes.data || [])
        .filter((inv: any) => inv.client_id === userProfileId)
        .slice(0, 3)
        .map((inv: any) => ({
          id: inv.id,
          invoiceNumber: inv.invoice_number,
          invoiceDate: inv.invoice_date,
          totalAmount: Number(inv.total_amount) || 0,
          status: inv.invoice_status,
        }));

      // Primary conversation
      let primaryConversation = null;
      if (conversationRes.data) {
        const rawConv = conversationRes.data as any;
        const prac = rawConv.practitioner;
        if (prac) {
          primaryConversation = {
            id: rawConv.id,
            practitionerName: [prac.first_name, prac.last_name].filter(Boolean).join(" ") || "Your Clinician",
            practitionerImage: prac.image || null,
          };
        }
      }

      // Curated resources
      const recentResources: ClientResourceSummary[] = (resourcesRes.data || []).map(
        (r: any) => ({
          id: r.id,
          title: r.title,
          description: r.description,
          category: r.category,
          resource_type: r.resource_type,
          image_url: r.image_url || null,
          created_at: r.created_at,
          author_name: [r.author?.first_name, r.author?.last_name].filter(Boolean).join(" ") || "PsycheSync Clinician",
        })
      );

      return {
        data: {
          clientName,
          upcomingSession,
          pendingAssessments,
          unpaidInvoices,
          primaryConversation,
          recentResources,
        },
        error: null,
      };
    } catch (err: unknown) {
      console.error("Error in getClientDashboardData:", err);
      return {
        data: null,
        error: err instanceof Error ? err.message : "Failed to load portal",
      };
    }
  }
);
