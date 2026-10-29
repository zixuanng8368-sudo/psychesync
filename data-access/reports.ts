import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import {
  ComprehensiveReportData,
  PractitionerDropdownOption,
  ReportAppointmentMetrics,
  ReportCaseMetrics,
  ReportClientMetrics,
  ReportFilterParams,
  ReportFinancialMetrics,
  ReportTimeRange,
} from "@/type/reports";

function getTimeRangeBounds(range: ReportTimeRange = "all"): {
  startDate: string | null;
  endDate: string | null;
  label: string;
} {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const formatDate = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  switch (range) {
    case "today": {
      const todayStr = formatDate(now);
      return {
        startDate: todayStr,
        endDate: todayStr,
        label: "Today",
      };
    }
    case "last_30_days": {
      const past = new Date(now);
      past.setDate(past.getDate() - 30);
      return {
        startDate: formatDate(past),
        endDate: formatDate(now),
        label: "Last 30 Days",
      };
    }
    case "this_month": {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return {
        startDate: formatDate(firstDay),
        endDate: formatDate(lastDay),
        label: "This Month",
      };
    }
    case "this_quarter": {
      const currentQuarter = Math.floor(now.getMonth() / 3);
      const firstDay = new Date(now.getFullYear(), currentQuarter * 3, 1);
      const lastDay = new Date(now.getFullYear(), (currentQuarter + 1) * 3, 0);
      return {
        startDate: formatDate(firstDay),
        endDate: formatDate(lastDay),
        label: "This Quarter",
      };
    }
    case "this_year": {
      const firstDay = new Date(now.getFullYear(), 0, 1);
      const lastDay = new Date(now.getFullYear(), 11, 31);
      return {
        startDate: formatDate(firstDay),
        endDate: formatDate(lastDay),
        label: "This Year",
      };
    }
    case "all":
    default:
      return {
        startDate: null,
        endDate: null,
        label: "All Time",
      };
  }
}

function calculateAge(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const dob = new Date(dateStr);
  if (isNaN(dob.getTime())) return null;
  const diffMs = Date.now() - dob.getTime();
  const ageDate = new Date(diffMs);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
}

/**
 * Server-only function to fetch comprehensive analytical reporting data.
 * Practitioners are strictly scoped to records related to themselves only.
 * Admins can view clinic-wide or filter by specific practitioner.
 */
export const getComprehensiveReportingData = cache(
  async (filters?: ReportFilterParams): Promise<ComprehensiveReportData> => {
    const { userProfileId, role } = await requireRole([
      "PRACTITIONER",
      "ADMIN",
    ]);
    const supabase = await createClient();

    // STRICT SCOPING GUARANTEE:
    // If user is a Practitioner, effectivePractitionerId is LOCKED to their own profile ID.
    // Practitioners cannot see other practitioners' data under any circumstances.
    const effectivePractitionerId =
      role === "PRACTITIONER"
        ? userProfileId
        : filters?.practitionerId && filters.practitionerId !== "ALL"
        ? filters.practitionerId
        : undefined;

    const timeRange = filters?.timeRange || "all";
    const { startDate, endDate, label: dateRangeLabel } = getTimeRangeBounds(timeRange);

    // 1. Fetch Scoped Practitioner Profile info (if filtered/scoped)
    let scopedPractitioner: PractitionerDropdownOption | null = null;
    if (effectivePractitionerId) {
      const { data: prof } = await supabase
        .from("user_profile")
        .select(`
          id,
          first_name,
          middle_name,
          last_name,
          email,
          practitioner_profile (
            specialization
          )
        `)
        .eq("id", effectivePractitionerId)
        .maybeSingle();

      if (prof) {
        const pProf = Array.isArray(prof.practitioner_profile)
          ? prof.practitioner_profile[0]
          : prof.practitioner_profile;
        scopedPractitioner = {
          id: prof.id,
          name: [prof.first_name, prof.middle_name, prof.last_name]
            .filter(Boolean)
            .join(" "),
          email: prof.email,
          specialization: pProf?.specialization ?? null,
        };
      }
    }

    // 2. Fetch Appointments
    let appointmentQuery = supabase
      .from("appointment")
      .select(`
        id,
        client_id,
        practitioner_id,
        appointment_date,
        start_time,
        end_time,
        appointment_status,
        billing_status,
        created_at,
        service:service!appointment_service_id_fkey (
          service_name,
          price
        ),
        service_mode:service_mode!appointment_service_mode_id_fkey (
          service_method
        )
      `)
      .order("appointment_date", { ascending: false });

    if (effectivePractitionerId) {
      appointmentQuery = appointmentQuery.eq(
        "practitioner_id",
        effectivePractitionerId
      );
    }
    if (startDate) {
      appointmentQuery = appointmentQuery.gte("appointment_date", startDate);
    }
    if (endDate) {
      appointmentQuery = appointmentQuery.lte("appointment_date", endDate);
    }

    // 3. Fetch Cases
    let caseQuery = supabase
      .from("case")
      .select(`
        id,
        client_id,
        practitioner_id,
        case_title,
        diagnosis,
        case_status,
        opened_date,
        closed_date,
        created_at
      `)
      .order("opened_date", { ascending: false });

    if (effectivePractitionerId) {
      caseQuery = caseQuery.eq("practitioner_id", effectivePractitionerId);
    }
    if (startDate) {
      caseQuery = caseQuery.gte("opened_date", startDate);
    }
    if (endDate) {
      caseQuery = caseQuery.lte("opened_date", endDate);
    }

    // 4. Fetch Invoices with Items & Payments
    let invoiceQuery = supabase
      .from("invoice")
      .select(`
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
          middle_name,
          last_name,
          email
        ),
        items:invoice_item!invoice_item_invoice_id_fkey (
          id,
          appointment_id,
          description,
          quantity,
          unit_price,
          line_total,
          appointment:appointment!invoice_item_appointment_id_fkey (
            id,
            practitioner_id
          )
        ),
        payments:payment!payment_invoice_id_fkey (
          id,
          amount_paid,
          payment_method,
          payment_status,
          created_at
        )
      `)
      .order("invoice_date", { ascending: false });

    if (startDate) {
      invoiceQuery = invoiceQuery.gte("invoice_date", startDate);
    }
    if (endDate) {
      invoiceQuery = invoiceQuery.lte("invoice_date", endDate);
    }

    // 5. Fetch Feedback
    let feedbackQuery = supabase
      .from("appointment_feedback")
      .select(`
        id,
        rating,
        feedback_text,
        practitioner_id,
        created_at
      `);

    if (effectivePractitionerId) {
      feedbackQuery = feedbackQuery.eq(
        "practitioner_id",
        effectivePractitionerId
      );
    }

    // 6. Fetch Unbilled Appointments
    let unbilledApptsQuery = supabase
      .from("appointment")
      .select(`
        id,
        practitioner_id,
        service:service!appointment_service_id_fkey (
          price
        )
      `)
      .eq("billing_status", "UNBILLED");

    if (effectivePractitionerId) {
      unbilledApptsQuery = unbilledApptsQuery.eq(
        "practitioner_id",
        effectivePractitionerId
      );
    }

    // 7. Fetch All Clients with Profiles & Relations (for Demographics & Portfolio)
    const clientQuery = supabase
      .from("user_profile")
      .select(`
        id,
        first_name,
        middle_name,
        last_name,
        email,
        phone_number,
        created_at,
        client_profile:client_profile!client_profile_client_id_fkey (
          gender,
          dateOfBirth,
          emergency_contact_name,
          emergency_contact_phone
        ),
        cases:case!case_client_id_fkey (
          id,
          practitioner_id,
          case_title,
          case_status
        ),
        appointments:appointment!appointment_client_id_fkey (
          id,
          practitioner_id,
          appointment_status
        )
      `)
      .eq("role", "CLIENT")
      .order("created_at", { ascending: false });

    // Execute queries in parallel
    const [
      apptsRes,
      casesRes,
      invoicesRes,
      feedbackRes,
      unbilledRes,
      clientsRes,
    ] = await Promise.all([
      appointmentQuery,
      caseQuery,
      invoiceQuery,
      feedbackQuery,
      unbilledApptsQuery,
      clientQuery,
    ]);

    const rawAppointments = apptsRes.data ?? [];
    const rawCases = casesRes.data ?? [];
    const rawInvoices = invoicesRes.data ?? [];
    const rawFeedback = feedbackRes.data ?? [];
    const rawUnbilled = unbilledRes.data ?? [];
    const rawClients = clientsRes.data ?? [];

    // Filter Invoices by Practitioner if scoped
    interface RawItem {
      appointment?: { practitioner_id?: string | null } | null;
      line_total?: number | string;
    }
    interface RawInvoiceRecord {
      id: string;
      invoice_number: number | string;
      invoice_date: string;
      total_amount: number | string;
      invoice_status: string;
      client?: {
        first_name?: string;
        middle_name?: string | null;
        last_name?: string;
      } | null;
      items?: RawItem[] | null;
      payments?: Array<{
        amount_paid: number | string;
        payment_method: string;
        payment_status: string;
      }> | null;
    }

    let relevantInvoices: RawInvoiceRecord[] = (rawInvoices as unknown as RawInvoiceRecord[]) ?? [];
    if (effectivePractitionerId) {
      relevantInvoices = relevantInvoices.filter((inv) =>
        (inv.items ?? []).some(
          (item) => item.appointment?.practitioner_id === effectivePractitionerId
        )
      );
    }

    // -------------------------------------------------------------
    // FINANCIAL METRICS CALCULATION
    // -------------------------------------------------------------
    let totalRevenueCollected = 0;
    let totalPendingReceivables = 0;
    const paymentMethodBreakdown = {
      onlineBanking: 0,
      card: 0,
      cash: 0,
    };

    for (const inv of relevantInvoices) {
      // Pending receivables on ISSUED invoices
      if (inv.invoice_status === "ISSUED") {
        totalPendingReceivables += Number(inv.total_amount) || 0;
      }

      // Payments made
      for (const pay of inv.payments ?? []) {
        if (pay.payment_status === "COMPLETED") {
          const amt = Number(pay.amount_paid) || 0;
          totalRevenueCollected += amt;
          if (pay.payment_method === "ONLINE_BANKING") {
            paymentMethodBreakdown.onlineBanking += amt;
          } else if (pay.payment_method === "CARD") {
            paymentMethodBreakdown.card += amt;
          } else if (pay.payment_method === "CASH") {
            paymentMethodBreakdown.cash += amt;
          }
        }
      }
    }

    const totalInvoicesIssued = relevantInvoices.length;
    const totalPaidInvoices = relevantInvoices.filter(
      (i) => i.invoice_status === "PAID"
    ).length;
    const settlementRate =
      totalInvoicesIssued > 0
        ? Math.round((totalPaidInvoices / totalInvoicesIssued) * 100)
        : 100;

    const totalUnbilledAppointments = rawUnbilled.length;
    const unbilledPotentialRevenue = rawUnbilled.reduce((acc, a) => {
      // @ts-expect-error nested service price
      const price = Number(a.service?.price) || 0;
      return acc + price;
    }, 0);

    const recentInvoices = relevantInvoices.slice(0, 5).map((inv) => {
      const clientName = inv.client
        ? [inv.client.first_name, inv.client.middle_name, inv.client.last_name]
            .filter(Boolean)
            .join(" ")
        : "Direct Patient";
      return {
        id: inv.id,
        invoiceNumber: inv.invoice_number,
        date: inv.invoice_date,
        clientName,
        amount: Number(inv.total_amount) || 0,
        status: inv.invoice_status,
      };
    });

    const financial: ReportFinancialMetrics = {
      totalRevenueCollected,
      totalPendingReceivables,
      settlementRate,
      totalInvoicesIssued,
      totalPaidInvoices,
      totalUnbilledAppointments,
      unbilledPotentialRevenue,
      paymentMethodBreakdown,
      recentInvoices,
    };

    // -------------------------------------------------------------
    // CLIENT PORTFOLIO & DEMOGRAPHICS CALCULATION
    // -------------------------------------------------------------
    interface RawClientProfileItem {
      gender?: string | null;
      dateOfBirth?: string | null;
      emergency_contact_name?: string | null;
      emergency_contact_phone?: string | null;
    }
    interface RawClientItem {
      id: string;
      first_name: string;
      middle_name: string | null;
      last_name: string;
      email: string | null;
      created_at: string;
      client_profile?: RawClientProfileItem | RawClientProfileItem[] | null;
      cases?: Array<{
        id: string;
        practitioner_id: string;
        case_title: string;
        case_status: string;
      }> | null;
      appointments?: Array<{
        id: string;
        practitioner_id: string;
        appointment_status: string;
      }> | null;
    }

    let scopedClients: RawClientItem[] = (rawClients as unknown as RawClientItem[]) ?? [];

    // If scoped to a practitioner, filter strictly to clients who share a case or appointment with them!
    if (effectivePractitionerId) {
      scopedClients = scopedClients.filter((c) => {
        const hasCase = (c.cases ?? []).some(
          (cs) => cs.practitioner_id === effectivePractitionerId
        );
        const hasAppt = (c.appointments ?? []).some(
          (ap) => ap.practitioner_id === effectivePractitionerId
        );
        return hasCase || hasAppt;
      });
    }

    const totalClients = scopedClients.length;
    const activeClients = scopedClients.filter((c) => {
      const myCases = effectivePractitionerId
        ? (c.cases ?? []).filter(
            (cs) => cs.practitioner_id === effectivePractitionerId
          )
        : c.cases ?? [];
      return myCases.some((cs) => cs.case_status === "OPEN");
    }).length;

    // New clients count in the selected time range
    const newClientsCount = scopedClients.filter((c) => {
      if (!startDate) return true;
      const cDate = c.created_at?.split("T")[0];
      if (!cDate) return false;
      if (startDate && cDate < startDate) return false;
      if (endDate && cDate > endDate) return false;
      return true;
    }).length;

    // Emergency contact compliance rate
    const validEmergencyCount = scopedClients.filter((c) => {
      const cp = Array.isArray(c.client_profile)
        ? c.client_profile[0]
        : c.client_profile;
      return (
        Boolean(cp?.emergency_contact_name?.trim()) &&
        Boolean(cp?.emergency_contact_phone?.trim())
      );
    }).length;

    const emergencyContactRate =
      totalClients > 0
        ? Math.round((validEmergencyCount / totalClients) * 100)
        : 100;

    // Gender breakdown
    const genderBreakdown = { male: 0, female: 0, unspecified: 0 };
    // Age breakdown
    const ageGroups = {
      under18: 0,
      age18to25: 0,
      age26to40: 0,
      age41to60: 0,
      age60plus: 0,
      unspecified: 0,
    };

    for (const c of scopedClients) {
      const cp = Array.isArray(c.client_profile)
        ? c.client_profile[0]
        : c.client_profile;
      const g = cp?.gender?.toUpperCase();
      if (g === "MALE") genderBreakdown.male++;
      else if (g === "FEMALE") genderBreakdown.female++;
      else genderBreakdown.unspecified++;

      const age = calculateAge(cp?.dateOfBirth);
      if (age === null) {
        ageGroups.unspecified++;
      } else if (age < 18) {
        ageGroups.under18++;
      } else if (age <= 25) {
        ageGroups.age18to25++;
      } else if (age <= 40) {
        ageGroups.age26to40++;
      } else if (age <= 60) {
        ageGroups.age41to60++;
      } else {
        ageGroups.age60plus++;
      }
    }

    const recentClients = scopedClients.slice(0, 5).map((c) => {
      const name = [c.first_name, c.middle_name, c.last_name]
        .filter(Boolean)
        .join(" ");
      const relevantCases = effectivePractitionerId
        ? (c.cases ?? []).filter(
            (cs) => cs.practitioner_id === effectivePractitionerId
          )
        : c.cases ?? [];
      const activeCase = relevantCases.find((cs) => cs.case_status === "OPEN");

      const relevantAppts = effectivePractitionerId
        ? (c.appointments ?? []).filter(
            (ap) => ap.practitioner_id === effectivePractitionerId
          )
        : c.appointments ?? [];
      const completedSessions = relevantAppts.filter(
        (ap) => ap.appointment_status === "COMPLETED"
      ).length;

      return {
        id: c.id,
        name,
        email: c.email,
        joinedDate: c.created_at?.split("T")[0] ?? "-",
        activeCaseTitle: activeCase?.case_title ?? null,
        completedSessions,
      };
    });

    const clients: ReportClientMetrics = {
      totalClients,
      activeClients,
      newClientsCount,
      emergencyContactRate,
      genderBreakdown,
      ageGroups,
      recentClients,
    };

    // -------------------------------------------------------------
    // APPOINTMENT & SERVICE DELIVERY METRICS CALCULATION
    // -------------------------------------------------------------
    const totalAppointments = rawAppointments.length;
    let completedAppointments = 0;
    let confirmedAppointments = 0;
    let cancelledAppointments = 0;
    let noShowAppointments = 0;

    const modeBreakdown = {
      physical: 0,
      online: 0,
      both: 0,
    };

    const serviceStatsMap = new Map<string, { count: number; revenue: number }>();

    for (const a of rawAppointments) {
      const st = a.appointment_status;
      if (st === "COMPLETED") completedAppointments++;
      else if (st === "CONFIRMED") confirmedAppointments++;
      else if (st === "CANCEL" || st === "REJECTED") cancelledAppointments++;
      else if (st === "NO_SHOW" || st === "NO SHOW") noShowAppointments++;

      // @ts-expect-error service_mode method check
      const method = a.service_mode?.service_method?.toUpperCase();
      if (method === "ONLINE") modeBreakdown.online++;
      else if (method === "PHYSICAL") modeBreakdown.physical++;
      else if (method === "BOTH") modeBreakdown.both++;

      // @ts-expect-error service name and price check
      const sName = a.service?.service_name || "Standard Session";
      // @ts-expect-error service price check
      const sPrice = Number(a.service?.price) || 0;
      const existing = serviceStatsMap.get(sName) || { count: 0, revenue: 0 };
      existing.count += 1;
      existing.revenue += sPrice;
      serviceStatsMap.set(sName, existing);
    }

    const completionRate =
      totalAppointments > 0
        ? Math.round((completedAppointments / totalAppointments) * 100)
        : 100;
    const cancellationRate =
      totalAppointments > 0
        ? Math.round(
            ((cancelledAppointments + noShowAppointments) /
              totalAppointments) *
              100
          )
        : 0;

    const topServices = Array.from(serviceStatsMap.entries())
      .map(([serviceName, stat]) => ({
        serviceName,
        count: stat.count,
        revenue: stat.revenue,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Feedback calculations
    let totalFeedbackRatingSum = 0;
    const ratingDistribution = {
      star5: 0,
      star4: 0,
      star3: 0,
      star2: 0,
      star1: 0,
    };

    for (const fb of rawFeedback) {
      const r = Math.round(Number(fb.rating) || 0);
      if (r >= 1 && r <= 5) {
        totalFeedbackRatingSum += r;
        if (r === 5) ratingDistribution.star5++;
        else if (r === 4) ratingDistribution.star4++;
        else if (r === 3) ratingDistribution.star3++;
        else if (r === 2) ratingDistribution.star2++;
        else if (r === 1) ratingDistribution.star1++;
      }
    }

    const totalFeedbackCount = rawFeedback.length;
    const averageRating =
      totalFeedbackCount > 0
        ? Number((totalFeedbackRatingSum / totalFeedbackCount).toFixed(1))
        : null;

    const appointments: ReportAppointmentMetrics = {
      totalAppointments,
      completedAppointments,
      confirmedAppointments,
      cancelledAppointments,
      noShowAppointments,
      completionRate,
      cancellationRate,
      modeBreakdown,
      topServices,
      averageRating,
      totalFeedbackCount,
      ratingDistribution,
    };

    // -------------------------------------------------------------
    // CASES & CLINICAL OUTCOMES CALCULATION
    // -------------------------------------------------------------
    const totalCases = rawCases.length;
    const openCases = rawCases.filter((c) => c.case_status === "OPEN").length;
    const closedCases = rawCases.filter((c) => c.case_status === "CLOSED").length;
    const resolutionRate =
      totalCases > 0 ? Math.round((closedCases / totalCases) * 100) : 0;

    const diagnosisMap = new Map<string, number>();
    for (const c of rawCases) {
      if (typeof c.diagnosis === "string" && c.diagnosis.trim()) {
        const diagList = c.diagnosis
          .split(/[,;\n]+/)
          .map((d: string) => d.trim())
          .filter(Boolean);
        for (const d of diagList) {
          diagnosisMap.set(d, (diagnosisMap.get(d) || 0) + 1);
        }
      }
    }

    const topDiagnoses = Array.from(diagnosisMap.entries())
      .map(([diagnosis, count]) => ({ diagnosis, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const cases: ReportCaseMetrics = {
      totalCases,
      openCases,
      closedCases,
      resolutionRate,
      topDiagnoses,
    };

    return {
      financial,
      clients,
      appointments,
      cases,
      scopedPractitioner,
      isClinicWide: !effectivePractitionerId,
      filterTimeRange: timeRange,
      dateRangeLabel,
    };
  }
);
