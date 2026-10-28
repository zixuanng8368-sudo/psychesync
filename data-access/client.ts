import "server-only";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cache } from "react";
import {
  ClientDetail,
  ClientDossierAppointment,
  ClientDossierCase,
  ClientDossierData,
  ClientInvoice,
  ClientListFilterParams,
  ClientListItem,
  ClientMetrics,
  ClientProfileRecord,
  PaginatedClientsResponse,
} from "@/type/clients";

export type { ClientDetail };

/**
 * Backward-compatible client list query.
 */
export const getClients = cache(
  async (): Promise<{ data: ClientListItem[] | null; error: Error | null }> => {
    try {
      await requireRole(["PRACTITIONER", "ADMIN"]);
      const supabase = await createClient();

      const { data, error } = await supabase
        .from("user_profile")
        .select(
          "id, first_name, middle_name, last_name, email, image, phone_number, created_at",
        )
        .eq("role", "CLIENT")
        .order("created_at", { ascending: false });

      if (error) {
        return { data: null, error: new Error(error.message) };
      }

      return { data: (data as ClientListItem[]) || [], error: null };
    } catch (err: unknown) {
      return {
        data: null,
        error:
          err instanceof Error
            ? err
            : new Error("Failed to load clients."),
      };
    }
  },
);

/**
 * Fetches clients that the specified practitioner has clinical access to
 * (i.e., clients with whom the practitioner has at least one active or past case or appointment).
 */
export const getAccessibleClientsForPractitioner = cache(
  async (
    practitionerProfileId: string,
  ): Promise<{ data: ClientListItem[] | null; error: Error | null }> => {
    try {
      await requireRole(["PRACTITIONER", "ADMIN"]);
      const supabase = await createClient();

      const [casesRes, apptsRes] = await Promise.all([
        supabase
          .from("case")
          .select("client_id")
          .eq("practitioner_id", practitionerProfileId),
        supabase
          .from("appointment")
          .select("client_id")
          .eq("practitioner_id", practitionerProfileId),
      ]);

      const clientIds = Array.from(
        new Set([
          ...(casesRes.data ?? []).map((c) => c.client_id),
          ...(apptsRes.data ?? []).map((a) => a.client_id),
        ]),
      );

      if (clientIds.length === 0) {
        return { data: [], error: null };
      }

      const { data, error } = await supabase
        .from("user_profile")
        .select(
          "id, first_name, middle_name, last_name, email, image, phone_number, created_at",
        )
        .in("id", clientIds)
        .eq("role", "CLIENT")
        .order("first_name", { ascending: true });

      if (error) {
        return { data: null, error: new Error(error.message) };
      }

      return { data: (data as ClientListItem[]) || [], error: null };
    } catch (err: unknown) {
      return {
        data: null,
        error:
          err instanceof Error
            ? err
            : new Error("Failed to load accessible clients."),
      };
    }
  },
);

/**
 * Checks whether a practitioner has clinical access to a given client
 * (i.e., shares an active/past case or appointment).
 */
export async function canPractitionerAccessClient(
  practitionerProfileId: string,
  clientId: string,
): Promise<boolean> {
  try {
    const supabase = await createClient();

    const [caseRes, apptRes] = await Promise.all([
      supabase
        .from("case")
        .select("id")
        .eq("practitioner_id", practitionerProfileId)
        .eq("client_id", clientId)
        .limit(1)
        .maybeSingle(),
      supabase
        .from("appointment")
        .select("id")
        .eq("practitioner_id", practitionerProfileId)
        .eq("client_id", clientId)
        .limit(1)
        .maybeSingle(),
    ]);

    return Boolean(caseRes.data?.id || apptRes.data?.id);
  } catch (err) {
    console.error("Error checking practitioner client access:", err);
    return false;
  }
}

/**
 * Backward-compatible single client detail query.
 */
export const getClientDetailById = cache(
  async (
    clientId: string,
  ): Promise<{ data: ClientDetail | null; error: Error | null }> => {
    try {
      await requireRole(["PRACTITIONER", "ADMIN"]);
      const supabase = await createClient();

      const { data, error } = await supabase
        .from("user_profile")
        .select(
          `
          id,
          first_name,
          middle_name,
          last_name,
          email,
          image,
          phone_number,
          created_at,
          client_profile:client_profile!client_profile_client_id_fkey (*)
        `,
        )
        .eq("id", clientId)
        .eq("role", "CLIENT")
        .maybeSingle();

      if (error) {
        return { data: null, error: new Error(error.message) };
      }

      return { data: (data as unknown as ClientDetail) || null, error: null };
    } catch (err: unknown) {
      return {
        data: null,
        error:
          err instanceof Error
            ? err
            : new Error("Failed to load client details."),
      };
    }
  },
);

/**
 * Computes client portfolio KPIs (either for a specific practitioner or clinic-wide).
 */
export const getClientMetrics = cache(
  async (practitionerId?: string): Promise<ClientMetrics> => {
    await requireRole(["PRACTITIONER", "ADMIN"]);
    const supabase = await createClient();

    if (practitionerId) {
      // Practitioner personal portfolio metrics
      const [casesRes, apptsRes] = await Promise.all([
        supabase
          .from("case")
          .select("id, client_id, case_status")
          .eq("practitioner_id", practitionerId),
        supabase
          .from("appointment")
          .select("id, client_id, appointment_status")
          .eq("practitioner_id", practitionerId),
      ]);

      const myCases = casesRes.data ?? [];
      const myAppts = apptsRes.data ?? [];

      const assignedClientIds = Array.from(
        new Set([
          ...myCases.map((c) => c.client_id),
          ...myAppts.map((a) => a.client_id),
        ]),
      );

      const totalClients = assignedClientIds.length;
      const activeCaseCount = myCases.filter((c) => c.case_status === "OPEN").length;
      const completedAppointmentsCount = myAppts.filter(
        (a) => a.appointment_status === "COMPLETED",
      ).length;

      let emergencyContactRate = 100;
      if (assignedClientIds.length > 0) {
        const { data: profiles } = await supabase
          .from("client_profile")
          .select("client_id, emergency_contact_name, emergency_contact_phone")
          .in("client_id", assignedClientIds);

        const validEmergencyCount = (profiles ?? []).filter(
          (p) =>
            Boolean(p.emergency_contact_name?.trim()) &&
            Boolean(p.emergency_contact_phone?.trim()),
        ).length;

        emergencyContactRate = Math.round(
          (validEmergencyCount / assignedClientIds.length) * 100,
        );
      }

      return {
        totalClients,
        activeCaseCount,
        completedAppointmentsCount,
        emergencyContactRate,
      };
    }

    // Clinic-wide metrics (Admin)
    const [totalRes, activeCasesRes, completedApptsRes, emergencyProfilesRes] =
      await Promise.all([
        supabase
          .from("user_profile")
          .select("*", { count: "exact", head: true })
          .eq("role", "CLIENT"),
        supabase
          .from("case")
          .select("*", { count: "exact", head: true })
          .eq("case_status", "OPEN"),
        supabase
          .from("appointment")
          .select("*", { count: "exact", head: true })
          .eq("appointment_status", "COMPLETED"),
        supabase
          .from("client_profile")
          .select("emergency_contact_name, emergency_contact_phone"),
      ]);

    const totalClients = totalRes.count ?? 0;
    const activeCaseCount = activeCasesRes.count ?? 0;
    const completedAppointmentsCount = completedApptsRes.count ?? 0;

    const validEmergencyProfiles = (emergencyProfilesRes.data ?? []).filter(
      (p) =>
        Boolean(p.emergency_contact_name?.trim()) &&
        Boolean(p.emergency_contact_phone?.trim()),
    ).length;

    const emergencyContactRate =
      totalClients > 0
        ? Math.round((validEmergencyProfiles / totalClients) * 100)
        : 100;

    return {
      totalClients,
      activeCaseCount,
      completedAppointmentsCount,
      emergencyContactRate,
    };
  },
);

interface RawClientProfileRow {
  id: string;
  client_id: string;
  identification_number?: string | null;
  gender?: string | null;
  marital_status?: string | null;
  race?: string | null;
  religion?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  dateOfBirth?: string | null;
}

interface RawCaseRow {
  id: string;
  client_id: string;
  practitioner_id: string;
  case_title: string;
  case_status: "OPEN" | "CLOSED";
  opened_date: string;
  closed_date: string | null;
}

interface RawAppointmentRow {
  id: string;
  client_id: string;
  practitioner_id: string;
  appointment_date: string;
  start_time: string;
  appointment_status: string;
}

interface RawUserClientRow {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string | null;
  phone_number: string | null;
  image: string | null;
  created_at: string;
  client_profile?: RawClientProfileRow | RawClientProfileRow[] | null;
  cases?: RawCaseRow[] | null;
  appointments?: RawAppointmentRow[] | null;
}

/**
 * Fetches paginated, multi-dimensional filtered client roster.
 */
export async function getClientsPaginated({
  page = 1,
  pageSize = 10,
  search = "",
  caseStatus = "ALL",
  gender = "ALL",
  emergencyStatus = "ALL",
  practitionerId,
}: ClientListFilterParams): Promise<PaginatedClientsResponse> {
  await requireRole(["PRACTITIONER", "ADMIN"]);
  const supabase = await createClient();

  const sanitizedSearch = search.trim().replace(/[,()]/g, "");

  let query = supabase
    .from("user_profile")
    .select(
      `
      id,
      first_name,
      middle_name,
      last_name,
      email,
      phone_number,
      image,
      created_at,
      client_profile:client_profile!client_profile_client_id_fkey (
        id,
        identification_number,
        gender,
        marital_status,
        race,
        religion,
        emergency_contact_name,
        emergency_contact_phone,
        emergency_contact_relationship,
        dateOfBirth
      ),
      cases:case!case_client_id_fkey (
        id,
        client_id,
        practitioner_id,
        case_title,
        case_status,
        opened_date,
        closed_date
      ),
      appointments:appointment!appointment_client_id_fkey (
        id,
        client_id,
        practitioner_id,
        appointment_date,
        start_time,
        appointment_status
      )
    `,
    )
    .eq("role", "CLIENT")
    .order("created_at", { ascending: false });

  if (sanitizedSearch) {
    query = query.or(
      `first_name.ilike.%${sanitizedSearch}%,last_name.ilike.%${sanitizedSearch}%,email.ilike.%${sanitizedSearch}%,phone_number.ilike.%${sanitizedSearch}%`,
    );
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error querying clients list:", error);
    return {
      clients: [],
      count: 0,
      totalPages: 1,
      currentPage: 1,
    };
  }

  const rawRows = (data as unknown as RawUserClientRow[]) ?? [];

  // Transform and compute relational fields
  let transformed: ClientListItem[] = rawRows.map((row) => {
    const cp = Array.isArray(row.client_profile)
      ? row.client_profile[0]
      : row.client_profile;

    const cases = row.cases ?? [];
    const appointments = row.appointments ?? [];

    // Filter active case: if practitionerId is specified, check cases for this clinician, or any open case
    const relevantCases = practitionerId
      ? cases.filter((c) => c.practitioner_id === practitionerId)
      : cases;

    const activeCase =
      relevantCases.find((c) => c.case_status === "OPEN") ??
      cases.find((c) => c.case_status === "OPEN") ??
      null;

    const relevantAppts = practitionerId
      ? appointments.filter((a) => a.practitioner_id === practitionerId)
      : appointments;

    const completedAppts = relevantAppts.filter(
      (a) => a.appointment_status === "COMPLETED",
    ).length;

    // Sort appointments descending
    const sortedAppts = [...relevantAppts].sort((a, b) =>
      b.appointment_date.localeCompare(a.appointment_date),
    );

    const pastAppts = sortedAppts.filter(
      (a) => a.appointment_status === "COMPLETED",
    );
    const upcomingAppts = sortedAppts.filter(
      (a) => a.appointment_status === "CONFIRMED",
    );

    return {
      id: row.id,
      first_name: row.first_name,
      middle_name: row.middle_name,
      last_name: row.last_name,
      email: row.email,
      phone_number: row.phone_number,
      image: row.image,
      created_at: row.created_at,
      gender: cp?.gender ?? null,
      identification_number: cp?.identification_number ?? null,
      emergency_contact_name: cp?.emergency_contact_name ?? null,
      emergency_contact_phone: cp?.emergency_contact_phone ?? null,
      emergency_contact_relationship: cp?.emergency_contact_relationship ?? null,
      active_case: activeCase
        ? {
            id: activeCase.id,
            case_title: activeCase.case_title,
            opened_date: activeCase.opened_date,
          }
        : null,
      total_cases: relevantCases.length,
      last_appointment_date: pastAppts[0]?.appointment_date ?? null,
      next_appointment_date: upcomingAppts[0]?.appointment_date ?? null,
      completed_appointments_count: completedAppts,
    };
  });

  // Apply practitioner relationship scoping
  if (practitionerId) {
    transformed = transformed.filter((client) => {
      const rawRow = rawRows.find((r) => r.id === client.id);
      const hasCaseWithMe = (rawRow?.cases ?? []).some(
        (c) => c.practitioner_id === practitionerId,
      );
      const hasApptWithMe = (rawRow?.appointments ?? []).some(
        (a) => a.practitioner_id === practitionerId,
      );
      return hasCaseWithMe || hasApptWithMe;
    });
  }

  // Apply filters
  if (gender && gender !== "ALL") {
    transformed = transformed.filter(
      (c) => c.gender?.toUpperCase() === gender.toUpperCase(),
    );
  }

  if (emergencyStatus && emergencyStatus !== "ALL") {
    if (emergencyStatus === "COMPLETE") {
      transformed = transformed.filter(
        (c) =>
          Boolean(c.emergency_contact_name?.trim()) &&
          Boolean(c.emergency_contact_phone?.trim()),
      );
    } else if (emergencyStatus === "MISSING") {
      transformed = transformed.filter(
        (c) =>
          !c.emergency_contact_name?.trim() ||
          !c.emergency_contact_phone?.trim(),
      );
    }
  }

  if (caseStatus && caseStatus !== "ALL") {
    if (caseStatus === "ACTIVE") {
      transformed = transformed.filter((c) => Boolean(c.active_case));
    } else if (caseStatus === "CLOSED") {
      transformed = transformed.filter(
        (c) => !c.active_case && (c.total_cases ?? 0) > 0,
      );
    } else if (caseStatus === "NONE") {
      transformed = transformed.filter((c) => (c.total_cases ?? 0) === 0);
    }
  }

  const totalCount = transformed.length;
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(totalCount / safePageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  const startIndex = (currentPage - 1) * safePageSize;
  const paginatedClients = transformed.slice(
    startIndex,
    startIndex + safePageSize,
  );

  return {
    clients: paginatedClients,
    count: totalCount,
    totalPages,
    currentPage,
  };
}

/**
 * Fetches comprehensive longitudinal client dossier including profile, cases, and appointments.
 */
export async function getClientDossierById(
  clientId: string,
): Promise<{ data: ClientDossierData | null; error: Error | null }> {
  try {
    await requireRole(["PRACTITIONER", "ADMIN"]);
    const supabase = await createClient();

    const [userRes, casesRes, apptsRes] = await Promise.all([
      supabase
        .from("user_profile")
        .select(
          `
          id,
          first_name,
          middle_name,
          last_name,
          email,
          image,
          phone_number,
          created_at,
          client_profile:client_profile!client_profile_client_id_fkey (*)
        `,
        )
        .eq("id", clientId)
        .eq("role", "CLIENT")
        .maybeSingle(),

      supabase
        .from("case")
        .select(
          `
          id,
          client_id,
          practitioner_id,
          case_title,
          case_description,
          diagnosis,
          treatment_plan,
          case_status,
          opened_date,
          closed_date,
          created_at,
          updated_at,
          practitioner:user_profile!case_practitioner_id_fkey (
            id,
            first_name,
            middle_name,
            last_name
          )
        `,
        )
        .eq("client_id", clientId)
        .order("opened_date", { ascending: false }),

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
          billing_status,
          service:service!appointment_service_id_fkey (
            id,
            service_name,
            duration,
            price
          ),
          service_mode:service_mode!appointment_service_mode_id_fkey (
            id,
            service_method
          ),
          practitioner:user_profile!appointment_practitioner_id_fkey (
            id,
            first_name,
            middle_name,
            last_name
          ),
          feedback:appointment_feedback (
            id,
            rating,
            feedback_text,
            created_at
          )
        `,
        )
        .eq("client_id", clientId)
        .order("appointment_date", { ascending: false }),
    ]);

    if (userRes.error) {
      return { data: null, error: new Error(userRes.error.message) };
    }

    if (!userRes.data) {
      return { data: null, error: new Error("Client not found") };
    }

    const userData = userRes.data as unknown as RawUserClientRow;
    const cp = Array.isArray(userData.client_profile)
      ? userData.client_profile[0]
      : userData.client_profile;

    const rawAppts = (apptsRes.data as unknown as Record<string, unknown>[]) ?? [];
    const formattedAppts: ClientDossierAppointment[] = rawAppts.map((item) => {
      const s = Array.isArray(item.service) ? item.service[0] : item.service;
      const sm = Array.isArray(item.service_mode)
        ? item.service_mode[0]
        : item.service_mode;
      const p = Array.isArray(item.practitioner)
        ? item.practitioner[0]
        : item.practitioner;

      const fb = Array.isArray(item.feedback)
        ? item.feedback[0]
        : item.feedback;

      return {
        id: item.id as string,
        case_id: (item.case_id as string | null) || null,
        appointment_date: item.appointment_date as string,
        start_time: item.start_time as string,
        end_time: item.end_time as string,
        appointment_status: item.appointment_status as string,
        billing_status: item.billing_status as string,
        service: s || null,
        service_mode: sm || null,
        practitioner: p || null,
        feedback: fb || null,
      };
    });

    // Fetch invoices associated with this client's appointments
    const apptIds = formattedAppts.map((a) => a.id);
    let clientInvoices: ClientInvoice[] = [];

    if (apptIds.length > 0) {
      const { data: invoiceItems } = await supabase
        .from("invoice_item")
        .select(
          `
          id,
          appointment_id,
          invoice:invoice!invoice_item_invoice_id_fkey (
            id,
            invoice_number,
            invoice_date,
            subtotal,
            discount_amount,
            total_amount,
            invoice_status
          )
        `,
        )
        .in("appointment_id", apptIds);

      if (invoiceItems && invoiceItems.length > 0) {
        const invoiceMap = new Map<string, ClientInvoice>();
        for (const item of invoiceItems) {
          const inv = Array.isArray(item.invoice)
            ? item.invoice[0]
            : item.invoice;
          if (inv && !invoiceMap.has(inv.id)) {
            const linkedAppt = formattedAppts.find(
              (a) => a.id === item.appointment_id,
            );
            invoiceMap.set(inv.id, {
              id: inv.id,
              invoice_number: inv.invoice_number,
              invoice_date: inv.invoice_date,
              subtotal: Number(inv.subtotal) || 0,
              discount_amount: Number(inv.discount_amount) || 0,
              total_amount: Number(inv.total_amount) || 0,
              invoice_status: inv.invoice_status,
              appointment_id: item.appointment_id,
              service_name: linkedAppt?.service?.service_name ?? "Clinical Consultation",
            });
          }
        }
        clientInvoices = Array.from(invoiceMap.values());
      }
    }

    const totalBilled = clientInvoices.reduce(
      (sum, inv) => sum + (Number(inv.total_amount) || 0),
      0,
    );
    const totalPaid = clientInvoices
      .filter((i) => i.invoice_status === "PAID")
      .reduce((sum, inv) => sum + (Number(inv.total_amount) || 0), 0);
    const totalPending = clientInvoices
      .filter((i) => i.invoice_status === "ISSUED" || i.invoice_status === "DRAFT")
      .reduce((sum, inv) => sum + (Number(inv.total_amount) || 0), 0);
    const uninvoicedCount = formattedAppts.filter(
      (a) => a.billing_status === "UNBILLED",
    ).length;

    const rawCases = (casesRes.data as unknown as Record<string, unknown>[]) ?? [];
    const formattedCases: ClientDossierCase[] = rawCases.map((c) => {
      const p = Array.isArray(c.practitioner) ? c.practitioner[0] : c.practitioner;
      return {
        id: c.id as string,
        client_id: (c.client_id as string) || clientId,
        practitioner_id: (c.practitioner_id as string) || "",
        case_title: c.case_title as string,
        case_description: (c.case_description as string | null) || null,
        diagnosis: (c.diagnosis as string | null) || null,
        treatment_plan: (c.treatment_plan as string | null) || null,
        case_status: c.case_status as "OPEN" | "CLOSED",
        opened_date: c.opened_date as string,
        closed_date: (c.closed_date as string | null) || null,
        created_at: (c.created_at as string) || "",
        updated_at: (c.updated_at as string) || "",
        practitioner: p || null,
      };
    });

    const dossier: ClientDossierData = {
      id: userData.id,
      first_name: userData.first_name,
      middle_name: userData.middle_name,
      last_name: userData.last_name,
      email: userData.email,
      image: userData.image,
      phone_number: userData.phone_number,
      created_at: userData.created_at,
      client_profile: (cp as ClientProfileRecord) || null,
      cases: formattedCases,
      appointments: formattedAppts,
      invoices: clientInvoices,
      financialSummary: {
        totalBilled,
        totalPaid,
        totalPending,
        uninvoicedCount,
      },
    };

    return { data: dossier, error: null };
  } catch (err: unknown) {
    return {
      data: null,
      error:
        err instanceof Error
          ? err
          : new Error("Failed to load client dossier."),
    };
  }
}
