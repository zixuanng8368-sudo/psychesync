export type UserProfile = {
  id: string;
  user_id: string | null;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  image: string | null;
  role: string;
  phone_number: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
};

export type ClientProfileRecord = {
  id: string;
  client_id: string;
  identification_number?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  marital_status?: string | null;
  race?: string | null;
  religion?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type ClientDetail = {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string | null;
  image: string | null;
  phone_number: string | null;
  created_at: string;
  client_profile?: ClientProfileRecord[] | ClientProfileRecord | null;
};

export type ClientListItem = Pick<
  UserProfile,
  | "id"
  | "first_name"
  | "middle_name"
  | "last_name"
  | "email"
  | "image"
  | "phone_number"
  | "created_at"
> & {
  gender?: string | null;
  date_of_birth?: string | null;
  identification_number?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  emergency_contact_relationship?: string | null;
  active_case?: {
    id: string;
    case_title: string;
    opened_date: string;
  } | null;
  total_cases?: number;
  last_appointment_date?: string | null;
  next_appointment_date?: string | null;
  completed_appointments_count?: number;
};

export type ClientMetrics = {
  totalClients: number;
  activeCaseCount: number;
  completedAppointmentsCount: number;
  emergencyContactRate: number;
};

export type ClientListFilterParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  caseStatus?: "ALL" | "ACTIVE" | "CLOSED" | "NONE" | string;
  gender?: "ALL" | "MALE" | "FEMALE" | string;
  emergencyStatus?: "ALL" | "COMPLETE" | "MISSING" | string;
  practitionerId?: string; // If provided, limits visibility to practitioner's assigned roster
};

export type PaginatedClientsResponse = {
  clients: ClientListItem[];
  count: number;
  totalPages: number;
  currentPage: number;
};

export type ClientDossierAppointment = {
  id: string;
  case_id?: string | null;
  appointment_date: string;
  start_time: string;
  end_time: string;
  appointment_status: string;
  billing_status: string;
  service?: {
    id: string;
    service_name: string;
    duration: number;
    price: number;
  } | null;
  service_mode?: {
    id: string;
    service_method: string;
  } | null;
  practitioner?: {
    id: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
  } | null;
  feedback?: {
    id: string;
    rating: number;
    feedback_text: string | null;
    created_at: string;
  } | null;
};

export type ClientDossierCase = {
  id: string;
  client_id: string;
  practitioner_id: string;
  case_title: string;
  case_description: string | null;
  diagnosis: string | null;
  treatment_plan: string | null;
  case_status: "OPEN" | "CLOSED";
  opened_date: string;
  closed_date: string | null;
  created_at: string;
  updated_at: string;
  practitioner?: {
    id: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
  } | null;
};

export type ClientInvoice = {
  id: string;
  invoice_number: number;
  invoice_date: string;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  invoice_status: "DRAFT" | "ISSUED" | "PAID" | "VOID";
  appointment_id?: string | null;
  service_name?: string | null;
};

export type ClientFinancialSummary = {
  totalBilled: number;
  totalPaid: number;
  totalPending: number;
  uninvoicedCount: number;
};

export type ClientDossierData = {
  id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string | null;
  image: string | null;
  phone_number: string | null;
  created_at: string;
  client_profile?: ClientProfileRecord | null;
  cases: ClientDossierCase[];
  appointments: ClientDossierAppointment[];
  invoices: ClientInvoice[];
  financialSummary: ClientFinancialSummary;
};
